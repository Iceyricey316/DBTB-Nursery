// Runs the real migrations + seed on PGlite (Postgres in WASM) with small stubs
// for the Supabase pieces (auth, vault, pg_net, API roles), then checks RLS,
// the public form functions and the rebuild trigger as anon / user / admin.
import { PGlite, type Transaction } from '@electric-sql/pglite';
import { citext } from '@electric-sql/pglite/contrib/citext';
import { readdirSync, readFileSync } from 'node:fs';
import { beforeAll, describe, expect, it } from 'vitest';

const root = new URL('../../supabase/', import.meta.url);
const ADMIN = '00000000-0000-0000-0000-00000000a001';
const USER = '00000000-0000-0000-0000-00000000b001';

const SUPABASE_STUBS = `
  create role anon nologin;
  create role authenticated nologin;
  create schema auth;
  create table auth.users (id uuid primary key);
  create function auth.uid() returns uuid language sql stable
    as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
  grant usage on schema auth to anon, authenticated;
  grant usage on schema public to anon, authenticated;
  -- Supabase's default privileges: everything granted, RLS does the work.
  alter default privileges in schema public grant all on tables to anon, authenticated;
  alter default privileges in schema public grant all on functions to anon, authenticated;

  create schema vault;
  create table vault.decrypted_secrets (name text, decrypted_secret text);
  create schema net;
  create table net.calls (id serial, url text, timeout_ms int);
  -- Same parameters and defaults as pg_net's net.http_post.
  create function net.http_post(
    url text, body jsonb default '{}', params jsonb default '{}',
    headers jsonb default '{"Content-Type": "application/json"}', timeout_milliseconds int default 5000
  ) returns bigint
    language sql as $$ insert into net.calls (url, timeout_ms) values (url, timeout_milliseconds) returning id::bigint $$;
`;

let db: PGlite;

type Who = { role: 'anon' | 'authenticated'; sub?: string; ip?: string };

async function as<T>(who: Who, fn: (tx: Transaction) => Promise<T>): Promise<T> {
  return db.transaction(async (tx) => {
    await tx.exec(`set local role ${who.role}`);
    await tx.query(`select set_config('request.jwt.claim.sub', $1, true)`, [who.sub ?? '']);
    await tx.query(`select set_config('request.headers', $1, true)`, [
      JSON.stringify(who.ip ? { 'cf-connecting-ip': who.ip } : {}),
    ]);
    return fn(tx);
  });
}

const anon: Who = { role: 'anon' };
const user: Who = { role: 'authenticated', sub: USER };
const admin: Who = { role: 'authenticated', sub: ADMIN };

async function nextPickupDay(isoDow: 4 | 6, weeksAhead = 1): Promise<string> {
  const { rows } = await db.query<{ d: string }>(
    `select to_char(d, 'YYYY-MM-DD') as d
       from generate_series((now() at time zone 'America/Los_Angeles')::date + 1,
                            (now() at time zone 'America/Los_Angeles')::date + 60, interval '1 day') d
      where extract(isodow from d) = $1
      order by d offset $2 limit 1`,
    [isoDow, weeksAhead - 1],
  );
  return rows[0].d;
}

async function plantId(slug: string): Promise<string> {
  const { rows } = await db.query<{ id: string }>('select id from public.plants where slug = $1', [slug]);
  return rows[0].id;
}

async function rebuildCalls(): Promise<number> {
  const { rows } = await db.query<{ n: number }>('select count(*)::int as n from net.calls');
  return rows[0].n;
}

const order = (overrides: Record<string, unknown> = {}) => ({
  p_name: 'Pat Gardener',
  p_email: 'pat@example.com',
  p_phone: '(510) 555-0100',
  p_items: [],
  p_notes: null,
  p_website: null,
  p_elapsed_ms: 8000,
  ...overrides,
});

async function submitOrder(who: Who, args: Record<string, unknown>) {
  return as(who, (tx) =>
    tx.query<{ r: Record<string, unknown> }>(
      `select public.submit_order_request($1, $2, $3, $4::date, $5::jsonb, $6, $7, $8) as r`,
      [args.p_name, args.p_email, args.p_phone, args.p_pickup_date, JSON.stringify(args.p_items),
       args.p_notes, args.p_website, args.p_elapsed_ms],
    ),
  );
}

beforeAll(async () => {
  db = await PGlite.create({ extensions: { citext } });
  await db.exec(SUPABASE_STUBS);
  const migrations = readdirSync(new URL('migrations/', root)).filter((f) => f.endsWith('.sql')).sort();
  for (const file of migrations) {
    const sql = readFileSync(new URL(`migrations/${file}`, root), 'utf8')
      .replace(/drop extension if exists pg_net;/g, '').replace(/create extension if not exists pg_net[^;]*;/g, ''); // stubbed above
    await db.exec(sql);
  }
  await db.exec(readFileSync(new URL('seed.sql', root), 'utf8'));
  await db.exec(`
    insert into auth.users (id) values ('${ADMIN}'), ('${USER}');
    insert into public.user_roles (user_id, role) values ('${ADMIN}', 'owner');
    update public.plants set price_cents = 500, needs_review = false where slug = 'toyon';
    update public.plants set price_cents = 300 where slug = 'california-poppy';
    update public.plants set in_stock = false where slug = 'blue-oak';
    update public.plants set published = false where slug = 'chia';
  `);
});

describe('seed', () => {
  it('loads all 168 plants, every one flagged for review except the test edit', async () => {
    const { rows } = await db.query<{ total: number; review: number }>(
      'select count(*)::int as total, count(*) filter (where needs_review)::int as review from public.plants',
    );
    expect(rows[0]).toEqual({ total: 168, review: 167 });
  });
});

describe('public reads', () => {
  it('anon cannot read the plants table directly', async () => {
    await expect(as(anon, (tx) => tx.query('select * from public.plants'))).rejects.toThrow(/permission denied/);
  });

  it('anon reads published plants through plant_catalog', async () => {
    const { rows } = await as(anon, (tx) => tx.query<{ slug: string }>('select slug from public.plant_catalog'));
    expect(rows).toHaveLength(167);
    expect(rows.find((r) => r.slug === 'chia')).toBeUndefined();
  });

  it('hides unreviewed facts and shows reviewed ones', async () => {
    const { rows } = await as(anon, (tx) =>
      tx.query<Record<string, unknown>>(
        `select slug, scientific_name, plant_type, sun, water from public.plant_catalog
          where slug in ('toyon', 'california-poppy') order by slug`,
      ),
    );
    expect(rows).toEqual([
      { slug: 'california-poppy', scientific_name: null, plant_type: null, sun: null, water: null },
      { slug: 'toyon', scientific_name: 'Heteromeles arbutifolia', plant_type: 'shrub', sun: ['full', 'part'], water: 'low' },
    ]);
  });

  it('anon sees only active announcements in their window', async () => {
    await db.exec(`
      insert into public.announcements (message, active) values ('Live now', true), ('Draft', false);
      insert into public.announcements (message, active, ends_at) values ('Expired', true, now() - interval '1 day');
    `);
    const { rows } = await as(anon, (tx) => tx.query<{ message: string }>('select message from public.announcements'));
    expect(rows.map((r) => r.message)).toEqual(['Live now']);
  });

  it('signed-in non-admins see only the live announcement; admins see drafts and expired ones too', async () => {
    const read = (who: Who) =>
      as(who, (tx) => tx.query<{ message: string }>('select message from public.announcements order by message'));
    expect((await read(user)).rows.map((r) => r.message)).toEqual(['Live now']);
    expect((await read(admin)).rows.map((r) => r.message)).toEqual(['Draft', 'Expired', 'Live now']);
  });

  it.each([
    'public.subscribers', 'public.order_requests', 'public.order_request_items', 'public.user_roles',
    'private.form_rate_limits',
  ])('anon cannot read %s', async (table) => {
    await expect(as(anon, (tx) => tx.query(`select * from ${table}`))).rejects.toThrow(/permission denied/);
  });

  it('anon cannot write announcements or plants', async () => {
    await expect(
      as(anon, (tx) => tx.query(`insert into public.announcements (message, active) values ('spam', true)`)),
    ).rejects.toThrow(/permission denied/);
    await expect(as(anon, (tx) => tx.query(`update public.plants set price_cents = 1`))).rejects.toThrow(
      /permission denied/,
    );
  });
});

describe('admin is checked by role, not by being logged in', () => {
  it('a signed-in non-admin sees no plants rows, orders or subscribers', async () => {
    await as(user, async (tx) => {
      expect((await tx.query('select * from public.plants')).rows).toHaveLength(0);
      expect((await tx.query('select * from public.order_requests')).rows).toHaveLength(0);
      expect((await tx.query('select * from public.subscribers')).rows).toHaveLength(0);
      expect((await tx.query(`update public.plants set price_cents = 1 returning id`)).rows).toHaveLength(0);
      expect((await tx.query<{ ok: boolean }>('select public.is_admin() as ok')).rows[0].ok).toBe(false);
    });
  });

  it('a non-admin cannot grant themselves a role', async () => {
    await expect(
      as(user, (tx) => tx.query(`insert into public.user_roles (user_id, role) values ('${USER}', 'owner')`)),
    ).rejects.toThrow(/permission denied/);
  });

  it('an owner can edit plants', async () => {
    const { rows } = await as(admin, (tx) =>
      tx.query(`update public.plants set stock_count = 12 where slug = 'toyon' returning id`),
    );
    expect(rows).toHaveLength(1);
  });
});

describe('subscribe()', () => {
  const subscribe = (who: Who, email: string, extra: { website?: string; elapsed?: number } = {}) =>
    as(who, (tx) =>
      tx.query(`select public.subscribe($1, null, array['newsletter','inventory'], 'test', $2, $3)`, [
        email, extra.website ?? null, extra.elapsed ?? 8000,
      ]),
    );

  it('stores a new subscriber and silently ignores a duplicate (case-insensitive)', async () => {
    await subscribe(anon, 'Fern@Example.com');
    await expect(subscribe(anon, 'fern@example.com')).resolves.toBeDefined();
    const { rows } = await db.query(`select * from public.subscribers where email = 'fern@example.com'`);
    expect(rows).toHaveLength(1);
  });

  it('drops honeypot and too-fast submissions without an error', async () => {
    await subscribe(anon, 'bot1@example.com', { website: 'http://spam' });
    await subscribe(anon, 'bot2@example.com', { elapsed: 500 });
    const { rows } = await db.query(`select * from public.subscribers where email like 'bot%'`);
    expect(rows).toHaveLength(0);
  });

  it('rejects a bad email with a field hint', async () => {
    await expect(subscribe(anon, 'not-an-email')).rejects.toMatchObject({ hint: 'email' });
  });

  it('rate limits by client IP', async () => {
    const who: Who = { role: 'anon', ip: '203.0.113.9' };
    for (let i = 0; i < 5; i++) await subscribe(who, `ip${i}@example.com`);
    await expect(subscribe(who, 'ip5@example.com')).rejects.toMatchObject({ hint: 'form' });
  });
});

describe('submit_order_request()', () => {
  it('creates an order with server-side prices and flags unpriced items as estimated', async () => {
    const pickup = await nextPickupDay(4);
    const { rows } = await submitOrder(anon, order({
      p_pickup_date: pickup,
      p_items: [
        { plant_id: await plantId('toyon'), quantity: 2 },
        { plant_id: await plantId('california-poppy'), quantity: 3 },
        { plant_id: await plantId('yerba-buena'), quantity: 1 }, // no price yet
      ],
    }));
    const result = rows[0].r;
    expect(result).toMatchObject({ subtotal_cents: 1900, has_unpriced_items: true, pickup_date: pickup });
    expect(String(result.ref)).toMatch(/^DBTB-[A-HJKMNP-Z2-9]{6}$/);

    const items = await db.query<{ plant_name_snapshot: string; unit_price_cents_snapshot: number | null }>(
      `select i.plant_name_snapshot, i.unit_price_cents_snapshot from public.order_request_items i
         join public.order_requests o on o.id = i.order_id where o.public_ref = $1 order by 1`,
      [result.ref],
    );
    expect(items.rows).toEqual([
      { plant_name_snapshot: 'California poppy', unit_price_cents_snapshot: 300 },
      { plant_name_snapshot: 'Toyon', unit_price_cents_snapshot: 500 },
      { plant_name_snapshot: 'Yerba Buena', unit_price_cents_snapshot: null },
    ]);
  });

  it('leaves subtotal null when nothing is priced', async () => {
    const { rows } = await submitOrder(anon, order({
      p_email: 'unpriced@example.com',
      p_pickup_date: await nextPickupDay(6),
      p_items: [{ plant_id: await plantId('yerba-buena'), quantity: 1 }],
    }));
    expect(rows[0].r).toMatchObject({ subtotal_cents: null, has_unpriced_items: true });
  });

  it('does not decrement stock', async () => {
    const before = await db.query<{ stock_count: number }>(`select stock_count from public.plants where slug = 'toyon'`);
    await submitOrder(anon, order({
      p_email: 'stock@example.com',
      p_pickup_date: await nextPickupDay(4),
      p_items: [{ plant_id: await plantId('toyon'), quantity: 5 }],
    }));
    const after = await db.query<{ stock_count: number }>(`select stock_count from public.plants where slug = 'toyon'`);
    expect(after.rows[0].stock_count).toBe(before.rows[0].stock_count);
  });

  it.each([
    ['out of stock', 'blue-oak', /out of stock/],
    ['unpublished', 'chia', /no longer available/],
  ])('rejects %s plants', async (_label, slug, message) => {
    await expect(
      submitOrder(anon, order({
        p_email: `${slug}@example.com`,
        p_pickup_date: await nextPickupDay(4),
        p_items: [{ plant_id: await plantId(slug), quantity: 1 }],
      })),
    ).rejects.toMatchObject({ hint: 'items', message: expect.stringMatching(message) });
  });

  it('rejects days other than Thursday and Saturday, past dates, far dates and closures', async () => {
    const items = [{ plant_id: await plantId('toyon'), quantity: 1 }];
    const thursday = await nextPickupDay(4);
    const friday = new Date(`${thursday}T00:00:00Z`);
    friday.setUTCDate(friday.getUTCDate() + 1);

    for (const date of [friday.toISOString().slice(0, 10), '2020-01-02', await nextPickupDay(4, 8)]) {
      await expect(submitOrder(anon, order({ p_email: 'dates@example.com', p_pickup_date: date, p_items: items })))
        .rejects.toMatchObject({ hint: 'pickup_date' });
    }

    const closedSaturday = await nextPickupDay(6, 2);
    await db.query(`insert into public.closures (closed_on, reason) values ($1, 'Wildflower Show')`, [closedSaturday]);
    await expect(
      submitOrder(anon, order({ p_email: 'dates@example.com', p_pickup_date: closedSaturday, p_items: items })),
    ).rejects.toMatchObject({ hint: 'pickup_date', message: expect.stringContaining('Wildflower Show') });
  });

  it('validates contact details and quantities', async () => {
    const pickup = await nextPickupDay(4);
    const items = [{ plant_id: await plantId('toyon'), quantity: 1 }];
    await expect(submitOrder(anon, order({ p_name: ' ', p_pickup_date: pickup, p_items: items })))
      .rejects.toMatchObject({ hint: 'name' });
    await expect(submitOrder(anon, order({ p_phone: '555', p_pickup_date: pickup, p_items: items })))
      .rejects.toMatchObject({ hint: 'phone' });
    await expect(submitOrder(anon, order({ p_pickup_date: pickup, p_items: [] })))
      .rejects.toMatchObject({ hint: 'items' });
    await expect(submitOrder(anon, order({ p_pickup_date: pickup, p_items: [{ plant_id: 'nope', quantity: 1 }] })))
      .rejects.toMatchObject({ hint: 'items' });
    await expect(
      submitOrder(anon, order({ p_pickup_date: pickup, p_items: [{ plant_id: items[0].plant_id, quantity: 500 }] })),
    ).rejects.toMatchObject({ hint: 'items' });
  });

  it('honeypot returns a fake reference and stores nothing', async () => {
    const before = (await db.query<{ n: number }>('select count(*)::int as n from public.order_requests')).rows[0].n;
    const { rows } = await submitOrder(anon, order({
      p_website: 'spam', p_pickup_date: await nextPickupDay(4), p_items: [],
    }));
    expect(rows[0].r.ref).toMatch(/^DBTB-/);
    const after = (await db.query<{ n: number }>('select count(*)::int as n from public.order_requests')).rows[0].n;
    expect(after).toBe(before);
  });

  it('admin can change status and notes, but not customer details', async () => {
    await as(admin, async (tx) => {
      const { rows } = await tx.query(`update public.order_requests set status = 'ready', admin_notes = 'Pulled' returning id`);
      expect(rows.length).toBeGreaterThan(0);
    });
    await expect(as(admin, (tx) => tx.query(`update public.order_requests set email = 'x@example.com'`)))
      .rejects.toThrow(/permission denied/);
  });
});

describe('site rebuild trigger', () => {
  it('skips when the Vault secret is missing', async () => {
    const before = await rebuildCalls();
    await db.query(`update public.plants set description = 'No secret yet' where slug = 'toyon'`);
    expect(await rebuildCalls()).toBe(before);
  });

  it('fires on page-affecting changes and skips live-only fields', async () => {
    await db.exec(`insert into vault.decrypted_secrets values ('vercel_deploy_hook_url', 'https://api.vercel.com/hook/test')`);
    const start = await rebuildCalls();

    await db.query(`update public.plants set price_cents = 700, stock_count = 3, in_stock = true where slug = 'toyon'`);
    expect(await rebuildCalls()).toBe(start);

    await db.query(`update public.plants set description = 'Bright red winter berries' where slug = 'toyon'`);
    expect(await rebuildCalls()).toBe(start + 1);

    await db.query(`update public.plants set featured = true where plant_type = 'tree'`); // bulk edit, one call
    expect(await rebuildCalls()).toBe(start + 2);

    await db.query(`insert into public.plants (slug, common_name) values ('test-plant', 'Test plant')`);
    expect(await rebuildCalls()).toBe(start + 3);

    await db.query(`delete from public.plants where slug = 'test-plant'`);
    expect(await rebuildCalls()).toBe(start + 4);
  });

  it('rebuilds once per statement when announcements or closures change', async () => {
    const start = await rebuildCalls();
    await db.query(`insert into public.announcements (message, active) values ('Closed for the Wildflower Show', true)`);
    expect(await rebuildCalls()).toBe(start + 1);
    await db.query(`update public.announcements set active = false`);
    expect(await rebuildCalls()).toBe(start + 2);
    await db.query(`insert into public.closures (closed_on, reason) values ('2030-04-25', 'Show'), ('2030-04-27', null)`);
    expect(await rebuildCalls()).toBe(start + 3);
    await db.query(`delete from public.closures where closed_on >= '2030-01-01'`);
    expect(await rebuildCalls()).toBe(start + 4);
  });

  it('anon cannot call the rebuild functions', async () => {
    for (const fn of ['request_site_rebuild', 'request_site_rebuild_on_change']) {
      const { rows } = await db.query<{ ok: boolean }>(`select has_function_privilege('anon', 'private.${fn}()', 'execute') as ok`);
      expect(rows[0].ok).toBe(false);
    }
  });

  it('calls the deploy hook with a 15 s timeout', async () => {
    const { rows } = await db.query<{ timeout_ms: number }>(
      'select timeout_ms from net.calls order by id desc limit 1',
    );
    expect(rows[0].timeout_ms).toBe(15000);
  });
});

import { Check, LoaderCircle } from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';
import { site, type SubscribeInterest } from '~/config/business';
import { getSupabase } from '~/lib/supabase';

type Field = 'email' | 'name' | 'interests' | 'form';
type Errors = Partial<Record<Field, string>>;

const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

/**
 * Newsletter / inventory-update signup through the subscribe() RPC.
 * Spam: a hidden "website" field and the time since the form appeared are
 * sent along; the database silently drops bot-looking submissions.
 * The success message is the same whether or not the email was already on
 * the list, so the form can't be used to check who has subscribed.
 */
export function NewsletterForm({ source, headingId }: { source: string; headingId?: string }) {
  const id = useId();
  const startedAt = useRef<number>(0);
  const emailRef = useRef<HTMLInputElement>(null);
  const interestsRef = useRef<HTMLFieldSetElement>(null);
  const [errors, setErrors] = useState<Errors>({});
  const [state, setState] = useState<'idle' | 'sending' | 'done'>('idle');
  const choices = site.subscribeInterests;

  useEffect(() => {
    startedAt.current = Date.now();
  }, []);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const email = String(form.get('email') ?? '').trim();
    const name = String(form.get('name') ?? '').trim();
    const interests = (choices.length > 1 ? form.getAll('interests') : choices.map((c) => c.value)) as SubscribeInterest[];

    const found: Errors = {};
    if (!EMAIL_RE.test(email)) found.email = 'Please enter a valid email address, like name@example.com.';
    if (interests.length === 0) found.interests = 'Please choose at least one kind of update.';
    setErrors(found);
    if (found.email) return emailRef.current?.focus();
    if (found.interests) return interestsRef.current?.querySelector('input')?.focus();

    setState('sending');
    const { error } = await getSupabase().rpc('subscribe', {
      p_email: email,
      p_name: name || null,
      p_interests: interests,
      p_source: source,
      p_website: String(form.get('website') ?? ''),
      p_elapsed_ms: Date.now() - startedAt.current,
    });

    if (!error) return setState('done');
    setState('idle');
    const field = (['email', 'name', 'interests'] as const).find((f) => f === error.hint);
    setErrors(
      field
        ? { [field]: error.message }
        : { form: error.code === 'P0001' ? error.message : 'Something went wrong. Please try again, or email us to sign up.' },
    );
    if (field === 'email') emailRef.current?.focus();
  }

  if (state === 'done') {
    return (
      <div role="status" className="flex items-start gap-3 rounded-2xl bg-cream-deep p-5">
        <Check aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-sage-deep" />
        <p>
          <span className="font-semibold">Thanks, you’re on the list!</span> We’ll email you when there’s news. You can
          unsubscribe any time.
        </p>
      </div>
    );
  }

  const input =
    'mt-1 block min-h-11 w-full rounded-xl border-2 border-border-strong bg-white px-3 text-base aria-[invalid=true]:border-soil';
  const describe = (f: Field) => (errors[f] ? `${id}-${f}-error` : undefined);

  return (
    <form onSubmit={onSubmit} noValidate aria-labelledby={headingId} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor={`${id}-email`} className="font-semibold">
            Email <span className="font-normal text-soil-muted">(required)</span>
          </label>
          <input
            ref={emailRef}
            id={`${id}-email`}
            name="email"
            type="email"
            autoComplete="email"
            inputMode="email"
            required
            maxLength={254}
            aria-invalid={errors.email ? true : undefined}
            aria-describedby={describe('email')}
            className={input}
          />
          <FieldError id={describe('email')} message={errors.email} />
        </div>
        <div>
          <label htmlFor={`${id}-name`} className="font-semibold">
            First name <span className="font-normal text-soil-muted">(optional)</span>
          </label>
          <input
            id={`${id}-name`}
            name="name"
            type="text"
            autoComplete="given-name"
            maxLength={100}
            aria-invalid={errors.name ? true : undefined}
            aria-describedby={describe('name')}
            className={input}
          />
          <FieldError id={describe('name')} message={errors.name} />
        </div>
      </div>

      {choices.length > 1 && (
        <fieldset ref={interestsRef} aria-describedby={describe('interests')}>
          <legend className="font-semibold">Send me</legend>
          <div className="mt-1 flex flex-wrap gap-x-6">
            {choices.map((c, i) => (
              <label key={c.value} className="flex min-h-11 cursor-pointer items-center gap-3">
                <input
                  type="checkbox"
                  name="interests"
                  value={c.value}
                  defaultChecked={i === 0}
                  className="size-5 accent-sage-deep"
                />
                <span>
                  {c.label} <span className="text-sm text-soil-muted">· {c.description}</span>
                </span>
              </label>
            ))}
          </div>
          <FieldError id={describe('interests')} message={errors.interests} />
        </fieldset>
      )}

      {/* Honeypot: hidden from people and screen readers; bots fill it in. */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
        <label htmlFor={`${id}-website`}>Website</label>
        <input id={`${id}-website`} name="website" type="text" tabIndex={-1} autoComplete="off" />
      </div>

      <div className="flex flex-wrap items-center gap-4">
        <button type="submit" disabled={state === 'sending'} className="btn-primary cursor-pointer gap-2 disabled:cursor-wait disabled:opacity-70">
          {state === 'sending' && <LoaderCircle aria-hidden="true" className="size-4 motion-safe:animate-spin" />}
          {state === 'sending' ? 'Signing up…' : 'Sign up'}
        </button>
        <p className="text-sm text-soil-muted">Unsubscribe any time.</p>
      </div>
      <FieldError id={describe('form')} message={errors.form} />
    </form>
  );
}

function FieldError({ id, message }: { id?: string; message?: string }) {
  return (
    <p id={id} role="alert" className="mt-1 text-sm font-semibold text-soil empty:hidden">
      {message}
    </p>
  );
}

import { business } from '~/config/business';
import type { Route } from './+types/home';

export function meta({}: Route.MetaArgs) {
  return [{ title: business.name }, { name: 'description', content: business.description }];
}

// Placeholder until Phase 2 builds the real home page.
export default function Home() {
  return (
    <>
      <h1>{business.name}</h1>
      <p>{business.description}</p>
    </>
  );
}

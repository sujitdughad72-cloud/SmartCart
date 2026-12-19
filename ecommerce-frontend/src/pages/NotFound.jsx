import { Link } from 'react-router-dom';
import { SearchX } from 'lucide-react';
import EmptyState from '../components/EmptyState';

export default function NotFound() {
  return (
    <main className="container section">
      <EmptyState icon={SearchX} title="This page doesn’t exist" text="Check the address or go back to the shop."
        action={<Link className="btn btn-cta" to="/">Back to shop</Link>} />
    </main>
  );
}

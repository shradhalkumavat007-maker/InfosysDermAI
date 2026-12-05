import { Link } from 'react-router-dom';
import { Compass } from 'lucide-react';

export function NotFoundPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-cool-100 px-4">
      <div className="card max-w-md p-8 text-center animate-fade-in">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-primary-50 text-primary-700">
          <Compass className="h-7 w-7" />
        </div>
        <p className="mt-4 text-5xl font-bold text-navy-900">404</p>
        <h1 className="mt-2 text-xl font-semibold text-navy-800">Page not found</h1>
        <p className="mt-2 text-sm text-cool-600">
          The page you're looking for doesn't exist or has been moved.
        </p>
        <Link to="/" className="btn-primary mt-6 px-4 py-2 text-sm">Back to Home</Link>
      </div>
    </div>
  );
}

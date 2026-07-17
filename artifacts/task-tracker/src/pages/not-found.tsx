import { Link } from 'wouter';
import { Home } from 'lucide-react';

export default function NotFound() {
  return (
    <div className="flex flex-col items-center justify-center min-h-[70vh] gap-4">
      <h1 className="text-6xl font-mono font-bold text-primary">404</h1>
      <p className="text-muted-foreground text-lg">System not found.</p>
      <Link href="/" className="flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground font-medium rounded-md hover-elevate mt-4">
        <Home size={16} />
        Return to Command Center
      </Link>
    </div>
  );
}
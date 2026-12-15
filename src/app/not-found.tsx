import Link from "next/link";

import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="mx-auto flex max-w-xl flex-col items-center px-4 py-32 text-center">
      <p className="text-neon-gradient font-display text-8xl">404</p>
      <h1 className="mt-4 text-3xl">This track skipped</h1>
      <p className="mt-2 text-muted-foreground">The page you’re after isn’t here.</p>
      <Button asChild variant="neon" className="mt-8">
        <Link href="/">Back to the party</Link>
      </Button>
    </div>
  );
}

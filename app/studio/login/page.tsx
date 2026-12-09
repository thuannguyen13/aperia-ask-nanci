import { Button, Input, Label } from "aperia-ds5"

export default async function StudioLoginPage({ searchParams }: { searchParams: Promise<{ next?: string; error?: string }> }) {
  const { next, error } = await searchParams
  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-6">
      <form method="post" action="/api/studio/login" className="flex w-full max-w-xs flex-col gap-3">
        <h1 className="text-xl font-semibold text-foreground">Demo Studio</h1>
        <input type="hidden" name="next" value={next ?? "/studio"} />
        <Label htmlFor="password" className="text-xs">Password</Label>
        <Input id="password" name="password" type="password" autoFocus required />
        {error && <p className="text-xs text-destructive">That password is wrong. Try again.</p>}
        <Button type="submit">Sign in</Button>
      </form>
    </div>
  )
}

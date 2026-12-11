import { Button, Card, CardContent, CardHeader, CardTitle, Field, FieldError, FieldLabel, Input } from "aperia-ds5"

export default async function StudioLoginPage({ searchParams }: { searchParams: Promise<{ next?: string; error?: string }> }) {
  const { next, error } = await searchParams
  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-6">
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle>Demo Studio</CardTitle>
        </CardHeader>
        <CardContent>
          <form method="post" action="/api/studio/login" className="flex flex-col gap-5">
            <input type="hidden" name="next" value={next ?? "/studio"} />
            <Field data-invalid={!!error}>
              <FieldLabel htmlFor="password">Password</FieldLabel>
              <Input id="password" name="password" type="password" autoFocus required aria-invalid={!!error} />
              {error && <FieldError>That password is wrong. Try again.</FieldError>}
            </Field>
            <Button type="submit">Sign in</Button>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}

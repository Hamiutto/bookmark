'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { Library, Loader2 } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Field, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'

function translateError(message: string) {
  if (/invalid login credentials/i.test(message)) return '邮箱或密码错误'
  if (/already registered/i.test(message)) return '该邮箱已注册，请直接登录'
  if (/password/i.test(message)) return '密码至少需要 6 位'
  if (/email not confirmed/i.test(message)) return '邮箱尚未确认，请先查收确认邮件'
  return message
}

export default function LoginPage() {
  const router = useRouter()
  const [mode, setMode] = useState<'signin' | 'signup'>('signin')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setLoading(true)
    const supabase = createClient()
    const { data, error: authError } =
      mode === 'signin'
        ? await supabase.auth.signInWithPassword({ email, password })
        : await supabase.auth.signUp({
            email,
            password,
            options: { emailRedirectTo: `${window.location.origin}/auth/callback` },
          })
    setLoading(false)

    if (authError) {
      setError(translateError(authError.message))
      return
    }

    // 邮箱确认开启时，注册不会立即返回 session
    if (mode === 'signup' && !data.session) {
      setError('注册成功，请查收确认邮件后登录')
      return
    }

    router.push('/')
    router.refresh()
  }

  return (
    <div className="flex min-h-svh items-center justify-center bg-background px-4">
      <div className="flex w-full max-w-sm flex-col gap-6">
        <div className="flex flex-col items-center gap-2 text-center">
          <span className="flex size-10 items-center justify-center rounded-xl bg-primary text-primary-foreground">
            <Library className="size-5" />
          </span>
          <h1 className="text-xl font-medium tracking-tight">Athenaeum</h1>
          <p className="text-sm text-muted-foreground">把收藏变成自己的知识库</p>
        </div>

        <Card className="shadow-none">
          <CardHeader>
            <CardTitle>{mode === 'signin' ? '登录' : '创建账号'}</CardTitle>
            <CardDescription>
              {mode === 'signin' ? '使用邮箱和密码登录' : '注册一个账号，开始建立你的知识库'}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={submit} className="flex flex-col gap-4">
              <FieldGroup>
                <Field>
                  <FieldLabel htmlFor="email">邮箱</FieldLabel>
                  <Input
                    id="email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    autoComplete="email"
                    required
                  />
                </Field>
                <Field>
                  <FieldLabel htmlFor="password">密码</FieldLabel>
                  <Input
                    id="password"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
                    minLength={6}
                    required
                  />
                </Field>
              </FieldGroup>

              {error ? <p className="text-xs text-destructive">{error}</p> : null}

              <Button type="submit" disabled={loading} className="w-full">
                {loading ? <Loader2 className="animate-spin" data-icon="inline-start" /> : null}
                {mode === 'signin' ? '登录' : '注册'}
              </Button>
            </form>
          </CardContent>
          <CardFooter className="justify-center">
            <button
              type="button"
              onClick={() => {
                setMode(mode === 'signin' ? 'signup' : 'signin')
                setError(null)
              }}
              className="text-xs text-muted-foreground underline decoration-border underline-offset-4 hover:text-foreground"
            >
              {mode === 'signin' ? '还没有账号？注册' : '已有账号？登录'}
            </button>
          </CardFooter>
        </Card>
      </div>
    </div>
  )
}

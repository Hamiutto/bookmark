'use client'

import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'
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
import { Field, FieldDescription, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'

function translateError(message: string) {
  if (/invalid login credentials/i.test(message)) return '邮箱或密码错误；如果还没有账号，请先注册'
  if (/already registered/i.test(message)) return '该邮箱已注册，请直接登录'
  if (/email not confirmed/i.test(message)) return '邮箱尚未确认，请先查收确认邮件'
  return message
}

/** 密码复杂度校验：≥8 位，且同时包含大写、小写、数字、特殊符号 */
function validatePassword(password: string): string | null {
  if (password.length < 8) return '密码至少需要 8 位'
  if (!/[a-z]/.test(password)) return '密码需包含小写字母'
  if (!/[A-Z]/.test(password)) return '密码需包含大写字母'
  if (!/\d/.test(password)) return '密码需包含数字'
  if (!/[^A-Za-z0-9]/.test(password)) return '密码需包含特殊符号'
  return null
}

export default function LoginPage() {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [mode, setMode] = useState<'signin' | 'signup'>('signin')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setSuccess(null)

    // 注册前先做前端校验：密码复杂度 + 两次输入一致
    if (mode === 'signup') {
      const pwError = validatePassword(password)
      if (pwError) {
        setError(pwError)
        return
      }
      if (password !== confirmPassword) {
        setError('两次输入的密码不一致')
        return
      }
    }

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

    if (mode === 'signup') {
      // 邮箱验证关闭时 signUp 会立即返回 session，这里清掉，做到「注册 ≠ 登录」
      if (data.session) {
        await supabase.auth.signOut()
        setSuccess('注册成功，请登录')
      } else {
        setSuccess('注册成功，请查收确认邮件后登录')
      }
      setMode('signin')
      setPassword('')
      setConfirmPassword('')
      return
    }

    // 用 transition 包住导航：isPending 会持续到 Dashboard 服务端渲染完成，避免按钮提前变回原样
    startTransition(() => {
      router.push('/')
      router.refresh()
    })
  }

  return (
    <div className="flex min-h-svh items-center justify-center bg-background px-4">
      <div className="flex w-full max-w-sm flex-col gap-6">
        <div className="flex flex-col items-center gap-2 text-center">
          <span className="flex size-10 items-center justify-center rounded-xl bg-primary text-primary-foreground">
            <Library className="size-5" />
          </span>
          <h1 className="text-xl font-medium tracking-tight">藏阅</h1>
          <p className="text-sm text-muted-foreground">把值得回看的，收藏下来</p>
        </div>

        <Card className="shadow-none">
          <CardHeader>
            <CardTitle>{mode === 'signin' ? '登录' : '创建账号'}</CardTitle>
            <CardDescription>
              {mode === 'signin' ? '使用邮箱和密码登录' : '注册一个账号，开始建立你的收藏'}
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
                    required
                  />
                  {mode === 'signup' ? (
                    <FieldDescription className="text-[11px]">
                      至少 8 位，且包含大写、小写字母、数字与特殊符号
                    </FieldDescription>
                  ) : null}
                </Field>
                {mode === 'signup' ? (
                  <Field>
                    <FieldLabel htmlFor="confirmPassword">确认密码</FieldLabel>
                    <Input
                      id="confirmPassword"
                      type="password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="••••••••"
                      autoComplete="new-password"
                      required
                    />
                  </Field>
                ) : null}
              </FieldGroup>

              {error ? <p className="text-xs text-destructive">{error}</p> : null}
              {success ? (
                <p className="text-xs text-emerald-600 dark:text-emerald-400">{success}</p>
              ) : null}

              <Button type="submit" disabled={loading || isPending} className="w-full">
                {loading || isPending ? (
                  <Loader2 className="animate-spin" data-icon="inline-start" />
                ) : null}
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
                setSuccess(null)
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

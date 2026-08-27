'use client'

import Link from 'next/link'
import { ArrowLeft, Sparkles } from 'lucide-react'
import { AppShell } from '@/components/app-shell'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { Field, FieldDescription, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'

export default function NewBookmarkPage() {
  return <AppShell><div className="mx-auto flex w-full max-w-3xl flex-col gap-8 px-4 py-8 lg:px-8 lg:py-10"><Button variant="ghost" size="sm" nativeButton={false} className="w-fit" render={<Link href="/" />}><ArrowLeft data-icon="inline-start" />返回 Dashboard</Button><header className="flex flex-col gap-2"><p className="font-mono text-[10px] tracking-[0.18em] text-muted-foreground uppercase">建立一条新的知识线索</p><h1 className="text-2xl font-medium leading-tight tracking-tight sm:text-3xl">添加收藏</h1><p className="text-sm text-muted-foreground">先保存，理解和整理可以稍后发生。</p></header><Card><CardHeader><CardTitle className="flex items-center gap-2 text-base"><Sparkles className="size-4 text-primary" />让 AI 帮你整理</CardTitle><p className="text-sm leading-relaxed text-muted-foreground">粘贴网址后，我们会在未来为你生成摘要、推荐 Topic，并发现它和已有收藏之间的关联。</p></CardHeader><CardContent><FieldGroup><Field><FieldLabel htmlFor="url">网址</FieldLabel><Input id="url" type="url" placeholder="https://example.com/article" autoFocus /><FieldDescription>支持任何公开网页、文章或文档链接。</FieldDescription></Field><Field><FieldLabel htmlFor="note">你的备注（可选）</FieldLabel><Textarea id="note" placeholder="为什么保存它？想回头验证什么？" rows={4} /></Field></FieldGroup></CardContent><CardFooter className="justify-end gap-2"><Button variant="ghost" nativeButton={false} render={<Link href="/" />}>取消</Button><Button>保存网址</Button></CardFooter></Card></div></AppShell>
}

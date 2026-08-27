'use client'

import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import { AppShell } from '@/components/app-shell'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { Field, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { bookmarks } from '@/lib/mock-data'

export default function EditBookmarkPage() {
  const bookmark = bookmarks[0]
  return <AppShell><div className="mx-auto flex w-full max-w-3xl flex-col gap-8 px-4 py-8 lg:px-8 lg:py-10"><Button variant="ghost" size="sm" nativeButton={false} className="w-fit" render={<Link href={`/bookmarks/${bookmark.slug}`} />}><ArrowLeft data-icon="inline-start" />返回详情</Button><header className="flex flex-col gap-2"><p className="font-mono text-[10px] tracking-[0.18em] text-muted-foreground uppercase">调整知识线索</p><h1 className="text-2xl font-medium leading-tight tracking-tight sm:text-3xl">编辑收藏</h1></header><Card><CardHeader><CardTitle className="text-base">收藏信息</CardTitle></CardHeader><CardContent><FieldGroup><Field><FieldLabel htmlFor="edit-title">标题</FieldLabel><Input id="edit-title" defaultValue={bookmark.title} /></Field><Field><FieldLabel htmlFor="edit-url">网址</FieldLabel><Input id="edit-url" type="url" defaultValue={bookmark.url} /></Field><Field><FieldLabel htmlFor="edit-summary">摘要</FieldLabel><Textarea id="edit-summary" defaultValue={bookmark.summary} rows={5} /></Field></FieldGroup></CardContent><CardFooter className="justify-end gap-2"><Button variant="ghost" nativeButton={false} render={<Link href={`/bookmarks/${bookmark.slug}`} />}>取消</Button><Button>保存修改</Button></CardFooter></Card></div></AppShell>
}

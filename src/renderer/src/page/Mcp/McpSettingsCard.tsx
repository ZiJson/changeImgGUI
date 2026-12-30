import { Badge } from '@renderer/components/ui/badge'
import { Button } from '@renderer/components/ui/button'
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle
} from '@renderer/components/ui/card'
import {
  CodeBlock,
  CodeBlockContent,
  CodeBlockHeader,
  CodeBlockTitle
} from '@renderer/components/ui/code-block'
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldGroup,
  FieldLabel,
  FieldTitle
} from '@renderer/components/ui/field'
import { Input } from '@renderer/components/ui/input'
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput
} from '@renderer/components/ui/input-group'
import { Skeleton } from '@renderer/components/ui/skeleton'
import { Spinner } from '@renderer/components/ui/spinner'
import { Switch } from '@renderer/components/ui/switch'
import { useSetting } from '@renderer/hooks/useSetting'
import { CheckIcon, CopyIcon } from 'lucide-react'
import { useState } from 'react'
import { DEFAULT_MCP_PORT, getMcpClientConfigSnippet, getMcpUrl } from '../../../../shared/settings'

const CopyField = ({ id, label, value }: { id: string; label: string; value: string }) => {
  const [copied, setCopied] = useState(false)

  const onCopy = async () => {
    await navigator.clipboard.writeText(value)
    setCopied(true)
    window.setTimeout(() => setCopied(false), 2000)
  }

  return (
    <Field>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <InputGroup>
        <InputGroupInput id={id} value={value} readOnly />
        <InputGroupAddon align="inline-end">
          <InputGroupButton
            size="icon-xs"
            aria-label={copied ? '已複製' : `複製${label}`}
            onClick={() => {
              void onCopy()
            }}
          >
            {copied ? <CheckIcon /> : <CopyIcon />}
          </InputGroupButton>
        </InputGroupAddon>
      </InputGroup>
    </Field>
  )
}

export const McpSettingsCard = () => {
  const {
    mcpConnection,
    mcpSettingsFilePath,
    isLoadingMcp,
    isUpdatingMcp,
    onMcpEnabledChange,
    onMcpPortCommit
  } = useSetting()
  const [portDraft, setPortDraft] = useState<string | null>(null)
  const enabled = mcpConnection?.enabled === true
  const running = mcpConnection?.running === true
  const port = mcpConnection?.port ?? DEFAULT_MCP_PORT
  const url = mcpConnection?.url ?? getMcpUrl(port)
  const token = mcpConnection?.token ?? ''
  const snippet = getMcpClientConfigSnippet(url, token)
  const portValue = portDraft ?? String(port)

  const commitPort = async () => {
    const next = Number(portValue)
    setPortDraft(null)
    if (!Number.isInteger(next) || next < 1 || next > 65535 || next === port) return
    await onMcpPortCommit(next)
  }

  return (
    <Card className="min-w-sm">
      <CardHeader>
        <CardTitle>本機 MCP</CardTitle>
        <CardDescription>
          預設關閉。開啟後只在本機監聽，並用 token 保護連線。可複製 URL、token 與 Cursor 設定片段。
        </CardDescription>
        <CardAction className="flex items-center gap-2">
          {isUpdatingMcp ? <Spinner /> : null}
          <Badge variant={running ? 'default' : 'secondary'}>{running ? '監聽中' : '未啟動'}</Badge>
        </CardAction>
      </CardHeader>
      <CardContent>
        {isLoadingMcp ? (
          <div className="flex flex-col gap-2">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-24 w-full" />
          </div>
        ) : (
          <FieldGroup>
            <FieldLabel htmlFor="mcp-enabled">
              <Field orientation="horizontal">
                <FieldContent>
                  <FieldTitle>開啟 MCP server</FieldTitle>
                  <FieldDescription>
                    {enabled ? '目前已開啟。關閉後會停止監聽。' : '目前關閉。開啟後才會開始監聽。'}
                  </FieldDescription>
                </FieldContent>
                <Switch
                  id="mcp-enabled"
                  checked={enabled}
                  disabled={isUpdatingMcp}
                  onCheckedChange={(checked) => {
                    void onMcpEnabledChange(checked)
                  }}
                />
              </Field>
            </FieldLabel>
            <Field>
              <FieldLabel htmlFor="mcp-port">Port</FieldLabel>
              <Input
                id="mcp-port"
                type="number"
                min={1}
                max={65535}
                value={portValue}
                disabled={isUpdatingMcp}
                onChange={(event) => setPortDraft(event.target.value)}
                onBlur={() => {
                  void commitPort()
                }}
                onKeyDown={(event) => {
                  if (event.key === 'Enter') {
                    event.preventDefault()
                    void commitPort()
                  }
                }}
              />
            </Field>
            <CopyField id="mcp-url" label="URL" value={url} />
            <CopyField id="mcp-token" label="Token" value={token} />
            <Field>
              <FieldLabel>Client 設定片段</FieldLabel>
              <FieldDescription>貼到 Cursor 或其他 MCP client 的設定。</FieldDescription>
              <CodeBlock>
                <CodeBlockHeader>
                  <CodeBlockTitle>mcp.json</CodeBlockTitle>
                </CodeBlockHeader>
                <CodeBlockContent wrap>{snippet}</CodeBlockContent>
                <div className="flex justify-end px-3 pb-3">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => void navigator.clipboard.writeText(snippet)}
                  >
                    <CopyIcon data-icon="inline-start" />
                    複製設定片段
                  </Button>
                </div>
              </CodeBlock>
            </Field>
            {mcpSettingsFilePath ? (
              <Field>
                <FieldLabel>設定檔</FieldLabel>
                <FieldDescription className="break-all">{mcpSettingsFilePath}</FieldDescription>
              </Field>
            ) : null}
          </FieldGroup>
        )}
      </CardContent>
    </Card>
  )
}

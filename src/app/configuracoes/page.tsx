import { supabase } from '@/lib/supabase'
import type { IcpConfig, IntegrationConfig } from '@/lib/types'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'
import { IcpForm } from '@/components/configuracoes/icp-form'
import { IntegracoesForm } from '@/components/configuracoes/integracoes-form'

export const dynamic = 'force-dynamic'

export default async function ConfiguracoesPage() {
  const [{ data: icpData }, { data: integData }] = await Promise.all([
    supabase.from('icp_config').select('*').single(),
    supabase.from('integration_config').select('id, n8n_webhook_url, atualizado_em').single(),
  ])

  // integration_config: busca sem expor claude_api_key (campo sensível)
  // Apenas verificamos se existe via campo auxiliar — o valor real fica no servidor
  const { data: hasKey } = await supabase
    .from('integration_config')
    .select('id')
    .not('claude_api_key', 'is', null)
    .single()

  const integConfig: IntegrationConfig = {
    id: integData?.id ?? '',
    n8n_webhook_url: integData?.n8n_webhook_url ?? null,
    claude_api_key: hasKey ? '***' : null, // indica se existe sem expor
    atualizado_em: integData?.atualizado_em ?? '',
  }

  return (
    <div className="max-w-2xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-white">Configurações</h1>
        <p className="text-sm text-gray-400 mt-0.5">ICP e integrações do ProspectAI</p>
      </div>

      <Tabs defaultValue="icp" className="space-y-4">
        <TabsList className="bg-gray-800 border border-gray-700 p-1 h-auto">
          <TabsTrigger
            value="icp"
            className="text-sm data-[state=active]:bg-gray-700 data-[state=active]:text-white text-gray-400"
          >
            Perfil ICP
          </TabsTrigger>
          <TabsTrigger
            value="integracoes"
            className="text-sm data-[state=active]:bg-gray-700 data-[state=active]:text-white text-gray-400"
          >
            Integrações
          </TabsTrigger>
        </TabsList>

        <TabsContent value="icp" className="mt-0">
          <div className="bg-gray-900 border border-gray-700 rounded-xl p-5">
            {icpData ? (
              <IcpForm icp={icpData as IcpConfig} />
            ) : (
              <p className="text-sm text-gray-500">Nenhuma configuração de ICP encontrada.</p>
            )}
          </div>
        </TabsContent>

        <TabsContent value="integracoes" className="mt-0">
          <div className="bg-gray-900 border border-gray-700 rounded-xl p-5">
            <IntegracoesForm config={integConfig} />
          </div>
        </TabsContent>
      </Tabs>
    </div>
  )
}

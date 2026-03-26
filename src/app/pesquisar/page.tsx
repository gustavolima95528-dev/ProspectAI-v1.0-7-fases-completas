import { ChatInterface } from '@/components/pesquisar/chat-interface'

export default function PesquisarPage() {
  return (
    <div className="flex flex-col h-full max-w-3xl mx-auto">
      <div className="shrink-0 mb-4">
        <h1 className="text-2xl font-bold text-white">Pesquisar</h1>
        <p className="text-sm text-gray-400 mt-0.5">Busca leads com IA via Instagram e Google Maps</p>
      </div>
      <div className="flex-1 min-h-0">
        <ChatInterface />
      </div>
    </div>
  )
}

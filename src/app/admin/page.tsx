"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Plus, Edit, Trash2, Settings, Shield } from "lucide-react";
import { Squad } from "@/lib/types/database";
import { useMetaAds } from "@/lib/hooks/use-meta-ads";
import { toast } from "sonner";

export default function AdminPage() {
  const [squads, setSquads] = useState<Squad[]>([]);
  const [loading, setLoading] = useState(true);
  const [isSquadDialogOpen, setIsSquadDialogOpen] = useState(false);
  const [editingSquad, setEditingSquad] = useState<Squad | null>(null);
  const [metaAdsAccountId, setMetaAdsAccountId] = useState("");
  const [isAccountIdDialogOpen, setIsAccountIdDialogOpen] = useState(false);
  
  const [squadFormData, setSquadFormData] = useState({
    name: "",
    commercial_goal: ""
  });

  const {
    connected: metaAdsConnected,
    loading: metaAdsLoading,
    error: metaAdsError,
    testConnection
  } = useMetaAds();

  // Buscar squads
  const fetchSquads = async () => {
    try {
      const response = await fetch('/api/squads');
      const result = await response.json();
      if (result.success) {
        setSquads(result.data);
      }
    } catch (error) {
      console.error('Erro ao buscar squads:', error);
      toast.error('Erro ao carregar squads');
    } finally {
      setLoading(false);
    }
  };

  // Buscar configuração do Meta Ads Account ID
  const fetchMetaAdsAccountId = async () => {
    try {
      const response = await fetch('/api/settings?key=meta_ads_account_id');
      const result = await response.json();
      if (result.success && result.data) {
        setMetaAdsAccountId(result.data.value);
      }
    } catch (error) {
      console.error('Erro ao buscar configuração:', error);
    }
  };

  useEffect(() => {
    fetchSquads();
    fetchMetaAdsAccountId();
    // Testar conexão automaticamente ao carregar a página
    testConnection();
  }, [testConnection]);

  // Abrir dialog para criar novo squad
  const handleCreateSquad = () => {
    setEditingSquad(null);
    setSquadFormData({ name: "", commercial_goal: "" });
    setIsSquadDialogOpen(true);
  };

  // Abrir dialog para editar squad
  const handleEditSquad = (squad: Squad) => {
    setEditingSquad(squad);
    setSquadFormData({
      name: squad.name,
      commercial_goal: squad.commercial_goal.toString()
    });
    setIsSquadDialogOpen(true);
  };

  // Deletar squad
  const handleDeleteSquad = async (id: number) => {
    if (!confirm('Tem certeza que deseja deletar este squad?')) {
      return;
    }

    try {
      const response = await fetch(`/api/squads/${id}`, {
        method: 'DELETE'
      });
      const result = await response.json();
      
      if (result.success) {
        toast.success('Squad deletado com sucesso');
        fetchSquads();
      } else {
        toast.error(result.error || 'Erro ao deletar squad');
      }
    } catch (error) {
      console.error('Erro ao deletar squad:', error);
      toast.error('Erro ao deletar squad');
    }
  };

  // Salvar squad
  const handleSubmitSquad = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      const data = {
        name: squadFormData.name,
        commercial_goal: parseFloat(squadFormData.commercial_goal)
      };

      const url = editingSquad 
        ? `/api/squads/${editingSquad.id}`
        : '/api/squads';
      
      const method = editingSquad ? 'PUT' : 'POST';

      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });

      const result = await response.json();

      if (result.success) {
        toast.success(editingSquad ? 'Squad atualizado!' : 'Squad cadastrado!');
        setIsSquadDialogOpen(false);
        fetchSquads();
      } else {
        toast.error(result.error || 'Erro ao salvar squad');
      }
    } catch (error) {
      console.error('Erro ao salvar squad:', error);
      toast.error('Erro ao salvar squad');
    }
  };

  // Salvar Meta Ads Account ID
  const handleSaveMetaAdsAccountId = async () => {
    try {
      const response = await fetch('/api/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          key: 'meta_ads_account_id',
          value: metaAdsAccountId
        })
      });

      const result = await response.json();

      if (result.success) {
        toast.success('Configuração salva! Reinicie a página para aplicar as mudanças.');
        setIsAccountIdDialogOpen(false);
        // Atualizar configuração no meta-ads-config
        window.location.reload();
      } else {
        toast.error(result.error || 'Erro ao salvar configuração');
      }
    } catch (error) {
      console.error('Erro ao salvar configuração:', error);
      toast.error('Erro ao salvar configuração');
    }
  };

  // Testar conexão Meta Ads
  const handleTestMetaAds = async () => {
    try {
      console.log('🔍 Admin - Iniciando teste de conexão...');
      await testConnection();
      
      // Aguardar um pouco para o estado atualizar
      setTimeout(() => {
        console.log('📊 Estado após teste:', { connected: metaAdsConnected, loading: metaAdsLoading });
        if (metaAdsConnected) {
          toast.success('Conexão com Meta Ads bem-sucedida!');
        } else {
          toast.error('Falha na conexão com Meta Ads. Verifique o console do servidor para detalhes.');
        }
      }, 1500);
    } catch (error: any) {
      console.error('❌ Erro no handleTestMetaAds:', error);
      toast.error(error.message || 'Erro ao testar conexão');
    }
  };

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-foreground">Administração</h1>
          <p className="text-sm sm:text-base text-muted-foreground mt-1 sm:mt-2">
            Gerencie squads e configurações do sistema
          </p>
        </div>
      </div>

      {/* Status Meta Ads */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Shield className="h-5 w-5" />
            Integração Meta Ads
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 mb-2">
                <Badge variant={metaAdsConnected ? "default" : "destructive"}>
                  {metaAdsConnected ? "Conectado" : "Desconectado"}
                </Badge>
                {metaAdsLoading && (
                  <span className="text-xs text-muted-foreground">Testando...</span>
                )}
              </div>
              <p className="text-sm text-muted-foreground">
                Status da integração com Meta Ads
              </p>
              {metaAdsError && (
                <p className="text-xs text-destructive mt-1">
                  Erro: {metaAdsError}
                </p>
              )}
            </div>
            <div className="flex flex-col sm:flex-row gap-2">
              <Button
                variant="outline"
                onClick={() => setIsAccountIdDialogOpen(true)}
                disabled={metaAdsLoading}
              >
                <Settings className="h-4 w-4 mr-2" />
                Configurar Account ID
              </Button>
              <Button
                onClick={handleTestMetaAds}
                disabled={metaAdsLoading}
              >
                {metaAdsLoading ? 'Testando...' : 'Testar Conexão'}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Gerenciar Squads */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Squads</CardTitle>
          <Button onClick={handleCreateSquad} size="sm" className="flex items-center gap-2">
            <Plus className="h-4 w-4" />
            Novo Squad
          </Button>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="text-center py-8 text-muted-foreground">Carregando...</div>
          ) : squads.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              Nenhum squad cadastrado
            </div>
          ) : (
            <div className="space-y-4">
              {squads.map((squad) => (
                <div
                  key={squad.id}
                  className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 p-4 border rounded-lg"
                >
                  <div className="flex-1">
                    <h3 className="font-semibold text-foreground">{squad.name}</h3>
                    <p className="text-sm text-muted-foreground">
                      Meta Comercial: {squad.commercial_goal.toLocaleString('pt-BR', {
                        style: 'currency',
                        currency: 'BRL',
                        minimumFractionDigits: 0,
                        maximumFractionDigits: 0
                      })}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleEditSquad(squad)}
                    >
                      <Edit className="h-4 w-4 mr-2" />
                      Editar
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleDeleteSquad(squad.id)}
                    >
                      <Trash2 className="h-4 w-4 mr-2 text-destructive" />
                      Remover
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Dialog de Squad */}
      <Dialog open={isSquadDialogOpen} onOpenChange={setIsSquadDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editingSquad ? 'Editar Squad' : 'Novo Squad'}
            </DialogTitle>
            <DialogDescription>
              Preencha os dados do squad
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmitSquad} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="squad_name">Nome do Squad *</Label>
              <Input
                id="squad_name"
                value={squadFormData.name}
                onChange={(e) => setSquadFormData({ ...squadFormData, name: e.target.value })}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="commercial_goal">Meta Comercial (Mensal) *</Label>
              <Input
                id="commercial_goal"
                type="number"
                step="0.01"
                min="0"
                value={squadFormData.commercial_goal}
                onChange={(e) => setSquadFormData({ ...squadFormData, commercial_goal: e.target.value })}
                required
              />
            </div>

            <div className="flex justify-end gap-3 pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsSquadDialogOpen(false)}
              >
                Cancelar
              </Button>
              <Button type="submit">
                {editingSquad ? 'Atualizar' : 'Cadastrar'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Dialog de Meta Ads Account ID */}
      <Dialog open={isAccountIdDialogOpen} onOpenChange={setIsAccountIdDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Configurar Meta Ads Account ID</DialogTitle>
            <DialogDescription>
              Altere o ID da conta de anúncios do Meta Ads
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="meta_ads_account_id">Account ID</Label>
              <Input
                id="meta_ads_account_id"
                value={metaAdsAccountId}
                onChange={(e) => setMetaAdsAccountId(e.target.value)}
                placeholder="act_XXXXXXXXXX"
              />
              <p className="text-xs text-muted-foreground">
                O ID deve começar com &quot;act_&quot;
              </p>
            </div>

            <div className="flex justify-end gap-3 pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsAccountIdDialogOpen(false)}
              >
                Cancelar
              </Button>
              <Button onClick={handleSaveMetaAdsAccountId}>
                Salvar
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}


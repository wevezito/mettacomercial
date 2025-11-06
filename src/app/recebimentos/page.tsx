"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Plus, Edit, Trash2, DollarSign } from "lucide-react";
import { Recebimento, Squad } from "@/lib/types/database";
import { toast } from "sonner";

export default function RecebimentosPage() {
  const [recebimentos, setRecebimentos] = useState<Recebimento[]>([]);
  const [squads, setSquads] = useState<Squad[]>([]);
  const [loading, setLoading] = useState(true);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingRecebimento, setEditingRecebimento] = useState<Recebimento | null>(null);
  
  const [formData, setFormData] = useState({
    client_name: "",
    receipt_date: new Date().toISOString().split('T')[0],
    amount: "",
    bank: "Conta simples" as "Conta simples" | "Asaas",
    payment_method: "Pix" as "Pix" | "Cartão de crédito",
    installments: 1,
    payment_type: "Novo cliente" as "Novo cliente" | "Renovação" | "Serviço",
    squad_id: null as number | null,
    notes: ""
  });

  // Buscar recebimentos
  const fetchRecebimentos = async () => {
    try {
      const response = await fetch('/api/recebimentos');
      const result = await response.json();
      if (result.success) {
        setRecebimentos(result.data);
      }
    } catch (error) {
      console.error('Erro ao buscar recebimentos:', error);
      toast.error('Erro ao carregar recebimentos');
    } finally {
      setLoading(false);
    }
  };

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
    }
  };

  useEffect(() => {
    fetchRecebimentos();
    fetchSquads();
  }, []);

  // Abrir dialog para criar novo
  const handleCreate = () => {
    setEditingRecebimento(null);
    setFormData({
      client_name: "",
      receipt_date: new Date().toISOString().split('T')[0],
      amount: "",
      bank: "Conta simples",
      payment_method: "Pix",
      installments: 1,
      payment_type: "Novo cliente",
      squad_id: null,
      notes: ""
    });
    setIsDialogOpen(true);
  };

  // Abrir dialog para editar
  const handleEdit = (recebimento: Recebimento) => {
    setEditingRecebimento(recebimento);
    setFormData({
      client_name: recebimento.client_name,
      receipt_date: recebimento.receipt_date,
      amount: recebimento.amount.toString(),
      bank: recebimento.bank,
      payment_method: recebimento.payment_method,
      installments: recebimento.installments,
      payment_type: recebimento.payment_type,
      squad_id: recebimento.squad_id,
      notes: recebimento.notes || ""
    });
    setIsDialogOpen(true);
  };

  // Deletar recebimento
  const handleDelete = async (id: number) => {
    if (!confirm('Tem certeza que deseja deletar este recebimento?')) {
      return;
    }

    try {
      const response = await fetch(`/api/recebimentos/${id}`, {
        method: 'DELETE'
      });
      const result = await response.json();
      
      if (result.success) {
        toast.success('Recebimento deletado com sucesso');
        fetchRecebimentos();
      } else {
        toast.error(result.error || 'Erro ao deletar recebimento');
      }
    } catch (error) {
      console.error('Erro ao deletar recebimento:', error);
      toast.error('Erro ao deletar recebimento');
    }
  };

  // Salvar recebimento
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      const data = {
        ...formData,
        amount: parseFloat(formData.amount),
        installments: formData.payment_method === 'Cartão de crédito' ? formData.installments : 1
      };

      const url = editingRecebimento 
        ? `/api/recebimentos/${editingRecebimento.id}`
        : '/api/recebimentos';
      
      const method = editingRecebimento ? 'PUT' : 'POST';

      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });

      const result = await response.json();

      if (result.success) {
        toast.success(editingRecebimento ? 'Recebimento atualizado!' : 'Recebimento cadastrado!');
        setIsDialogOpen(false);
        fetchRecebimentos();
      } else {
        toast.error(result.error || 'Erro ao salvar recebimento');
      }
    } catch (error) {
      console.error('Erro ao salvar recebimento:', error);
      toast.error('Erro ao salvar recebimento');
    }
  };

  // Calcular total
  const totalRecebimentos = recebimentos.reduce((sum, r) => sum + r.amount, 0);

  // Formatar valor
  const formatCurrency = (value: number) => {
    return value.toLocaleString('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    });
  };

  // Formatar data
  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('pt-BR');
  };

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-foreground">Recebimentos</h1>
          <p className="text-sm sm:text-base text-muted-foreground mt-1 sm:mt-2">
            Gerencie todos os recebimentos da empresa
          </p>
        </div>
        <div className="flex items-center gap-4">
          <Card className="p-4">
            <div className="text-sm text-muted-foreground">Total</div>
            <div className="text-xl font-bold text-foreground">
              {formatCurrency(totalRecebimentos)}
            </div>
          </Card>
          <Button onClick={handleCreate} className="flex items-center gap-2">
            <Plus className="h-4 w-4" />
            <span className="hidden sm:inline">Novo Recebimento</span>
            <span className="sm:hidden">Novo</span>
          </Button>
        </div>
      </div>

      {/* Lista de Recebimentos */}
      <Card>
        <CardHeader>
          <CardTitle>Lista de Recebimentos</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="text-center py-8 text-muted-foreground">Carregando...</div>
          ) : recebimentos.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              Nenhum recebimento cadastrado
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Cliente</TableHead>
                    <TableHead>Data</TableHead>
                    <TableHead>Valor</TableHead>
                    <TableHead>Banco</TableHead>
                    <TableHead>Forma</TableHead>
                    <TableHead>Tipo</TableHead>
                    <TableHead>Squad</TableHead>
                    <TableHead className="text-right">Ações</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {recebimentos.map((recebimento) => {
                    const squad = squads.find(s => s.id === recebimento.squad_id);
                    return (
                      <TableRow key={recebimento.id}>
                        <TableCell className="font-medium">{recebimento.client_name}</TableCell>
                        <TableCell>{formatDate(recebimento.receipt_date)}</TableCell>
                        <TableCell>{formatCurrency(recebimento.amount)}</TableCell>
                        <TableCell>{recebimento.bank}</TableCell>
                        <TableCell>
                          {recebimento.payment_method}
                          {recebimento.payment_method === 'Cartão de crédito' && recebimento.installments > 1 && (
                            <span className="text-xs text-muted-foreground ml-1">
                              ({recebimento.installments}x)
                            </span>
                          )}
                        </TableCell>
                        <TableCell>{recebimento.payment_type}</TableCell>
                        <TableCell>{squad?.name || '-'}</TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end gap-2">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleEdit(recebimento)}
                            >
                              <Edit className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleDelete(recebimento.id)}
                            >
                              <Trash2 className="h-4 w-4 text-destructive" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Dialog de Cadastro/Edição */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editingRecebimento ? 'Editar Recebimento' : 'Novo Recebimento'}
            </DialogTitle>
            <DialogDescription>
              Preencha os dados do recebimento
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="client_name">Nome do Cliente *</Label>
                <Input
                  id="client_name"
                  value={formData.client_name}
                  onChange={(e) => setFormData({ ...formData, client_name: e.target.value })}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="receipt_date">Data do Recebimento *</Label>
                <Input
                  id="receipt_date"
                  type="date"
                  value={formData.receipt_date}
                  onChange={(e) => setFormData({ ...formData, receipt_date: e.target.value })}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="amount">Valor do Recebimento *</Label>
                <Input
                  id="amount"
                  type="number"
                  step="0.01"
                  min="0"
                  value={formData.amount}
                  onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="bank">Banco *</Label>
                <Select
                  value={formData.bank}
                  onValueChange={(value: "Conta simples" | "Asaas") => setFormData({ ...formData, bank: value })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Conta simples">Conta simples</SelectItem>
                    <SelectItem value="Asaas">Asaas</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="payment_method">Forma de Pagamento *</Label>
                <Select
                  value={formData.payment_method}
                  onValueChange={(value: "Pix" | "Cartão de crédito") => 
                    setFormData({ 
                      ...formData, 
                      payment_method: value,
                      installments: value === 'Pix' ? 1 : formData.installments
                    })
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Pix">Pix</SelectItem>
                    <SelectItem value="Cartão de crédito">Cartão de crédito</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {formData.payment_method === 'Cartão de crédito' && (
                <div className="space-y-2">
                  <Label htmlFor="installments">Parcelas *</Label>
                  <Select
                    value={formData.installments.toString()}
                    onValueChange={(value) => setFormData({ ...formData, installments: parseInt(value) })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map(num => (
                        <SelectItem key={num} value={num.toString()}>{num}x</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}

              <div className="space-y-2">
                <Label htmlFor="payment_type">Tipo de Pagamento *</Label>
                <Select
                  value={formData.payment_type}
                  onValueChange={(value: "Novo cliente" | "Renovação" | "Serviço") => 
                    setFormData({ ...formData, payment_type: value })
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Novo cliente">Novo cliente</SelectItem>
                    <SelectItem value="Renovação">Renovação</SelectItem>
                    <SelectItem value="Serviço">Serviço</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="squad_id">Squad</Label>
                <Select
                  value={formData.squad_id?.toString() || "none"}
                  onValueChange={(value) => setFormData({ ...formData, squad_id: value === "none" ? null : parseInt(value) })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione o squad" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">Nenhum</SelectItem>
                    {squads.map(squad => (
                      <SelectItem key={squad.id} value={squad.id.toString()}>
                        {squad.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="notes">Observação</Label>
              <Textarea
                id="notes"
                value={formData.notes}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                rows={3}
              />
            </div>

            <div className="flex justify-end gap-3 pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsDialogOpen(false)}
              >
                Cancelar
              </Button>
              <Button type="submit">
                {editingRecebimento ? 'Atualizar' : 'Cadastrar'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}


import React, { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { useOutletContext, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import PageHeader from '@/components/shared/PageHeader';
import { Crown, User, ShieldAlert, Moon, Sun, Trash2 } from 'lucide-react';
import { cn } from '@/lib/utils';

// IMPORTAÇÕES DO SISTEMA DE ASSINATURA E VENDAS
import { useSubscription } from '@/hooks/useSubscription';
import UpgradeDialog from '@/components/shared/UpgradeDialog';

export default function SettingsPage() {
  const { user } = useOutletContext();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  
  // VIGILANTE DE ASSINATURA
  const { isPremium, loading: subLoading } = useSubscription(user?.id);
  const [isUpgradeOpen, setIsUpgradeOpen] = useState(false);

  const [profileName, setProfileName] = useState('');
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [passwordForm, setPasswordForm] = useState({ newPassword: '', confirmPassword: '' });
  const [isSavingPassword, setIsSavingPassword] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isDarkMode, setIsDarkMode] = useState(true);

  useEffect(() => {
    if (user) {
      setProfileName(user.user_metadata?.name || user.full_name || '');
    }
    setIsDarkMode(document.documentElement.classList.contains('dark'));
  }, [user]);

  const { data: profile } = useQuery({
    queryKey: ['profile', user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('behavioral_profiles')
        .select('*')
        .eq('user_id', user?.id)
        .maybeSingle();
      
      if (error) throw error;
      return data;
    },
    enabled: !!user?.id
  });

  const handleUpdateName = async () => {
    if (!profileName.trim()) {
      alert('O nome não pode ficar vazio.');
      return;
    }
    setIsSavingProfile(true);
    const { error } = await supabase.auth.updateUser({
      data: { name: profileName }
    });
    setIsSavingProfile(false);

    if (error) {
      alert(`Erro ao atualizar nome: ${error.message}`);
    } else {
      alert('Nome atualizado com sucesso!');
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      alert('As senhas não coincidem!');
      return;
    }
    if (passwordForm.newPassword.length < 6) {
      alert('A senha deve ter pelo menos 6 caracteres.');
      return;
    }

    setIsSavingPassword(true);
    const { error } = await supabase.auth.updateUser({
      password: passwordForm.newPassword
    });
    setIsSavingPassword(false);

    if (error) {
      alert(`Erro ao atualizar senha: ${error.message}`);
    } else {
      alert('Senha atualizada com sucesso!');
      setPasswordForm({ newPassword: '', confirmPassword: '' });
    }
  };

  // MOTOR DO TEMA EFETIVO
  const toggleTheme = () => {
    const html = document.documentElement;
    html.classList.toggle('dark');
    const isDark = html.classList.contains('dark');
    setIsDarkMode(isDark);
    localStorage.setItem('easyfinance-theme', isDark ? 'dark' : 'light');
  };

  // EXCLUSÃO DE CONTA EFETIVA
  const handleDeleteAccount = async () => {
    const confirm = window.confirm('ATENÇÃO: Esta ação é irreversível. Todos os seus dados financeiros serão apagados permanentemente. Deseja prosseguir?');
    if (!confirm) return;

    setIsDeleting(true);
    
    const { error } = await supabase.rpc('delete_user_account');

    if (error) {
      alert(`Erro ao excluir conta: ${error.message}`);
      setIsDeleting(false);
    } else {
      await supabase.auth.signOut();
      navigate('/login');
    }
  };

  return (
    <div className="p-4 md:p-8 max-w-2xl mx-auto space-y-6">
      <PageHeader title="Configurações" description="Gerencie seu perfil, preferências e plano de assinatura." />

      {/* PERFIL */}
      <Card className="bg-card border-border shadow-sm">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 font-display text-lg">
            <User className="w-5 h-5 text-primary" /> Dados do Perfil
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Nome de Exibição</Label>
              <Input 
                value={profileName} 
                onChange={(e) => setProfileName(e.target.value)}
                className="bg-secondary/50 border-border" 
              />
            </div>
            <div className="space-y-2">
              <Label>E-mail (Login)</Label>
              <Input value={user?.email || ''} disabled className="bg-secondary/20 border-border text-muted-foreground opacity-70" />
            </div>
          </div>
          <Button onClick={handleUpdateName} disabled={isSavingProfile} className="bg-primary text-primary-foreground hover:bg-primary/90">
            {isSavingProfile ? 'Salvando...' : 'Salvar Nome'}
          </Button>
        </CardContent>
      </Card>

      {/* PREFERÊNCIAS E TEMA */}
      <Card className="bg-card border-border shadow-sm">
        <CardHeader>
          <CardTitle className="font-display text-lg">Preferências</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-between p-4 rounded-lg border border-border bg-secondary/20">
            <div>
              <h4 className="font-medium text-sm">Tema do Aplicativo</h4>
              <p className="text-xs text-muted-foreground mt-1">Alterne entre o visual escuro ou claro.</p>
            </div>
            <Button variant="outline" size="icon" onClick={toggleTheme} className="rounded-full w-10 h-10 border-border">
              {isDarkMode ? <Moon className="w-5 h-5 text-primary" /> : <Sun className="w-5 h-5 text-yellow-500" />}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* ASSINATURA - SUBSTITUÍDO PELO BOTÃO DOURADO */}
      <Card className="bg-card border-border shadow-sm">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 font-display text-lg">
            <Crown className="w-5 h-5 text-amber-500" /> Assinatura
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="p-5 rounded-xl border border-border bg-secondary/20 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div>
              <h4 className="font-semibold">{isPremium ? 'Premium Ativo' : 'Plano Free'}</h4>
              <p className="text-sm text-muted-foreground mt-1">
                {isPremium
                  ? 'Você tem acesso ilimitado a todas as ferramentas do EasyFinance.'
                  : 'Faça o upgrade para desbloquear o Centro de Inteligência, Cartões e muito mais.'}
              </p>
            </div>
            {!isPremium && (
              <Button 
                onClick={() => setIsUpgradeOpen(true)}
                className="w-full sm:w-auto flex items-center justify-center gap-2 bg-gradient-to-r from-amber-500 to-yellow-400 text-amber-950 font-bold py-2.5 px-6 rounded-lg hover:from-amber-400 hover:to-yellow-300 transition-all shadow-md"
              >
                <Crown className="w-4 h-4" /> Fazer Upgrade
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {/* SEGURANÇA & EXCLUSÃO */}
      <Card className="bg-card border-border shadow-sm">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 font-display text-lg">
            <ShieldAlert className="w-5 h-5 text-primary" /> Segurança
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <form onSubmit={handlePasswordChange} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Nova Senha</Label>
                <Input 
                  type="password" 
                  placeholder="Mínimo 6 caracteres" 
                  value={passwordForm.newPassword}
                  onChange={(e) => setPasswordForm({...passwordForm, newPassword: e.target.value})}
                  className="bg-secondary/50 border-border" 
                />
              </div>
              <div className="space-y-2">
                <Label>Confirmar Nova Senha</Label>
                <Input 
                  type="password" 
                  placeholder="Repita a nova senha" 
                  value={passwordForm.confirmPassword}
                  onChange={(e) => setPasswordForm({...passwordForm, confirmPassword: e.target.value})}
                  className="bg-secondary/50 border-border" 
                />
              </div>
            </div>
            <Button type="submit" disabled={isSavingPassword || !passwordForm.newPassword} variant="secondary" className="border border-border">
              {isSavingPassword ? 'Atualizando...' : 'Atualizar Senha'}
            </Button>
          </form>

          <div className="pt-6 border-t border-border mt-6">
            <h4 className="font-medium text-sm text-destructive mb-1">Excluir Conta</h4>
            <p className="text-xs text-muted-foreground mb-4">
              Apagar sua conta removerá todos os seus dados permanentemente. Esta ação não pode ser desfeita.
            </p>
            <Button 
              onClick={handleDeleteAccount} 
              disabled={isDeleting} 
              variant="destructive" 
              className="bg-destructive/10 text-destructive hover:bg-destructive hover:text-destructive-foreground border border-destructive/20"
            >
              <Trash2 className="w-4 h-4 mr-2" />
              {isDeleting ? 'Excluindo...' : 'Excluir minha conta'}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* COMPONENTE DE VENDAS FLUTUANTE */}
      <UpgradeDialog isOpen={isUpgradeOpen} onClose={() => setIsUpgradeOpen(false)} />
    </div>
  );
}
import React, { useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "@/lib/supabase"; // Import do Supabase adicionado
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Mail, ArrowLeft, Loader2 } from "lucide-react";
import AuthLayout from "@/components/AuthLayout";

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    
    try {
      // Chamada real para o Supabase enviar o link mágico
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/reset-password`,
      });
      
      if (error) throw error;
      
    } catch (error) {
      console.error("Erro ao solicitar reset:", error);
      // Mantemos o padrão de segurança de sempre mostrar sucesso
      // para não vazar quais e-mails estão cadastrados no banco
    } finally {
      setLoading(false);
      setSent(true);
    }
  };

  return (
    <AuthLayout
      icon={Mail}
      title="Redefinir senha"
      subtitle="Enviaremos um link para redefinir"
      footer={
        <Link to="/login" className="text-primary font-medium hover:underline flex items-center justify-center">
          <ArrowLeft className="w-4 h-4 mr-2" />Voltar ao login
        </Link>
      }
    >
      {sent ? (
        <div className="p-4 rounded-xl bg-secondary/50 border border-border">
          <p className="text-sm text-foreground text-center font-medium leading-relaxed">
            Se uma conta existe com este e-mail, você receberá um link de redefinição em breve. Verifique também a pasta de Spam.
          </p>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="email">Endereço de email</Label>
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" aria-hidden="true" />
              <Input
                id="email"
                type="email"
                autoComplete="email"
                autoFocus
                placeholder="voce@exemplo.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="pl-10 h-12 bg-secondary/50"
                required
              />
            </div>
          </div>
          <Button type="submit" className="w-full h-12 font-bold" disabled={loading}>
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Enviando link...
              </>
            ) : (
              "Enviar link mágico"
            )}
          </Button>
        </form>
      )}
    </AuthLayout>
  );
}
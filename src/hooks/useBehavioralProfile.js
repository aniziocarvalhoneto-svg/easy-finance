import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase'; // <-- Nossa nova conexão segura

export const PROFILES = {
  impulsive_spender: {
    key: 'impulsive_spender',
    label: 'Gastador Impulsivo',
    emoji: '🛒',
    color: 'text-red-400',
    bgColor: 'bg-red-500/10',
    borderColor: 'border-red-500/20',
    tips: [
      { icon: '🚨', title: 'Regra das 48h', text: 'Antes de qualquer compra online, espere 48 horas. Muitas vezes o desejo passa.' },
      { icon: '🔔', title: 'Cuidado com notificações', text: 'Desative notificações de apps de e-commerce para evitar gatilhos de compra.' },
      { icon: '💳', title: 'Limite seu cartão', text: 'Configure um limite mensal para compras online e respeite-o rigorosamente.' },
      { icon: '📝', title: 'Lista antes de comprar', text: 'Nunca entre em loja (física ou online) sem uma lista definida previamente.' },
      { icon: '🎯', title: 'Visualize sua meta', text: 'Coloque a foto de um objetivo financeiro como papel de parede do celular.' },
    ],
  },
  anxious_saver: {
    key: 'anxious_saver',
    label: 'Poupador Ansioso',
    emoji: '🏦',
    color: 'text-blue-400',
    bgColor: 'bg-blue-500/10',
    borderColor: 'border-blue-500/20',
    tips: [
      { icon: '🎉', title: 'Você merece gastar!', text: 'Reserve 10% do seu orçamento para lazer e experiências. Isso não é desperdício.' },
      { icon: '🧘', title: 'Dinheiro é ferramenta', text: 'O objetivo do dinheiro é melhorar sua vida — não apenas acumular números.' },
      { icon: '🍽️', title: 'Investimento em experiências', text: 'Sair com amigos, viajar e se alimentar bem são formas válidas de usar seu dinheiro.' },
      { icon: '📊', title: 'Sua reserva está segura', text: 'Se você tem 6 meses de reserva, pode relaxar e gastar o excedente com tranquilidade.' },
      { icon: '🌈', title: 'Equilíbrio é riqueza', text: 'Qualidade de vida hoje também faz parte de uma vida financeira saudável.' },
    ],
  },
  strategic_investor: {
    key: 'strategic_investor',
    label: 'Investidor Estratégico',
    emoji: '📈',
    color: 'text-emerald-400',
    bgColor: 'bg-emerald-500/10',
    borderColor: 'border-emerald-500/20',
    tips: [
      { icon: '🔄', title: 'Diversifique mais', text: 'Revise sua alocação de ativos a cada trimestre para manter o equilíbrio da carteira.' },
      { icon: '📅', title: 'Aporte automático', text: 'Configure débito automático no dia do salário para garantir consistência nos aportes.' },
      { icon: '📚', title: 'Educação é retorno', text: 'Investir em conhecimento financeiro tem o maior ROI de todos os investimentos.' },
      { icon: '🧮', title: 'Custo real do dinheiro', text: 'Calcule sempre o custo de oportunidade antes de fazer grandes compras à vista.' },
      { icon: '🏆', title: 'Pensamento de longo prazo', text: 'Mantenha o foco nos objetivos de 5-10 anos, ignorando oscilações de curto prazo.' },
    ],
  },
  balanced: {
    key: 'balanced',
    label: 'Equilibrado',
    emoji: '⚖️',
    color: 'text-purple-400',
    bgColor: 'bg-purple-500/10',
    borderColor: 'border-purple-500/20',
    tips: [
      { icon: '✅', title: 'Continue assim!', text: 'Você tem um ótimo equilíbrio financeiro. O segredo é manter a consistência.' },
      { icon: '📈', title: 'Hora de evoluir', text: 'Com sua base sólida, considere aprender sobre renda variável para acelerar o patrimônio.' },
      { icon: '🎯', title: 'Metas audaciosas', text: 'Defina uma meta financeira desafiadora para os próximos 3 anos e trace o caminho.' },
      { icon: '👥', title: 'Compartilhe conhecimento', text: 'Ajudar amigos e família com finanças fortalece seus próprios hábitos.' },
      { icon: '🔍', title: 'Revise seus custos fixos', text: 'Mesmo quem é equilibrado pode encontrar economias ocultas nos gastos fixos mensais.' },
    ],
  },
};

export default function useBehavioralProfile(userId) {
  const { data, isLoading, refetch } = useQuery({
    queryKey: ['behavioral-profile', userId],
    queryFn: async () => {
      if (!userId) return null;
      
      // Busca direta e segura no banco de dados do Supabase
      const { data, error } = await supabase
        .from('behavioral_profiles')
        .select('*')
        .eq('user_id', userId)
        .maybeSingle(); // Usamos maybeSingle para não dar erro se o usuário for novo e ainda não tiver perfil

      if (error) {
        console.error("Erro ao buscar perfil comportamental:", error);
        return null;
      }

      return data;
    },
    enabled: !!userId,
  });

  const profile = data?.profile_type ? PROFILES[data.profile_type] : null;

  return { profileData: data, profile, isLoading, refetch };
}
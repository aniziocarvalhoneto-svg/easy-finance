// Este arquivo foi neutralizado.
// A inteligência do EasyFinance foi migrada com sucesso para o Supabase.
// Mantemos este objeto 'base44' vazio apenas como um dublê (dummy export), 
// garantindo que páginas que ainda não foram atualizadas não quebrem a compilação do React.

export const base44 = {
  auth: {
    me: async () => null,
    logout: async () => {},
  },
  entities: {
    Transaction: {
      list: async () => [],
      create: async () => {},
    },
    CreditCard: {
      list: async () => [],
    },
    BehavioralProfile: {
      filter: async () => [],
    }
  }
};
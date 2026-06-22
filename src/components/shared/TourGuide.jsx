import React, { useEffect } from 'react';
import { driver } from 'driver.js';
import 'driver.js/dist/driver.css';

export default function TourGuide() {
  useEffect(() => {
    const hasSeenTour = localStorage.getItem('hasSeenTour');
    
    if (!hasSeenTour) {
      const driverObj = driver({
        showProgress: false,
        showButtons: ['next', 'previous'],
        animate: true,
        nextBtnText: 'Avançar',
        prevBtnText: 'Voltar',
        doneBtnText: 'Concluir',
        // --- Adicionadas propriedades de Overlay ---
        overlayColor: 'black',
        overlayOpacity: 0.85, 
        // -------------------------------------------
        onDestroyed: () => {
          localStorage.setItem('hasSeenTour', 'true');
        },
        popoverClass: 'easyfinance-custom-tour',
steps: [
          {
            // Apagamos o element: 'body' aqui! Sem um elemento alvo, a tela toda escurece.
            popover: {
              title: 'Introdução ao Sistema',
              description: 'Preparamos uma ambientação rápida para você compreender a engenharia de controle do seu novo gerenciador financeiro.',
            }
          },
          {
            element: '.tour-balance',
            popover: {
              title: 'Fluxo de Caixa Operacional',
              description: 'Este painel monitora seu saldo líquido disponível. Gastos no cartão não afetam este índice até o pagamento da fatura, blindando seu poder de compra.',
              side: 'bottom', align: 'start'
            }
          },
          {
            element: '.tour-new-transaction',
            popover: {
              title: 'Lançamentos e Conciliação',
              description: 'Central de comandos para registrar receitas, despesas e investimentos. O motor computacional distribui parcelas e projeta vencimentos.',
              side: 'left', align: 'start'
            }
          },
          {
            element: '.tour-menu-transactions',
            popover: {
              title: 'Razão de Transações',
              description: 'Histórico completo e auditável de todas as movimentações com filtros avançados.',
              side: 'right', align: 'center'
            }
          },
          {
            element: '.tour-menu-budgets',
            popover: {
              title: 'Limites Orçamentários',
              description: 'Defina tetos mensais por categoria para gerenciar gastos de forma preventiva.',
              side: 'right', align: 'center'
            }
          },
          {
            element: '.tour-menu-goals',
            popover: {
              title: 'Projeção de Metas',
              description: 'Desenvolva objetivos financeiros. O recurso Aporte Externo permite capitalizar rendimentos sem interferir no fluxo de caixa regular.',
              side: 'right', align: 'center'
            }
          },
          {
            element: '.tour-menu-cards',
            popover: {
              title: 'Inteligência de Faturas (Premium)',
              description: 'Monitore o limite geral, simule faturas futuras, antecipe parcelas e importe extratos CSV com escala profissional.',
              side: 'right', align: 'center'
            }
          },
          {
            element: '.tour-menu-debts',
            popover: {
              title: 'Matriz de Dívidas (Premium)',
              description: 'Acesse métodos de amortização acelerada (Estratégia Avalanche) para estruturar um plano sistemático de quitação.',
              side: 'right', align: 'center'
            }
          },
          {
            element: '.tour-menu-profile',
            popover: {
              title: 'Anamnese Comportamental (Premium)',
              description: 'Diagnóstico de perfil de consumo com relatórios preditivos de eficiência baseados no seu comportamento.',
              side: 'right', align: 'center'
            }
          }
        ]
      });

      setTimeout(() => {
        driverObj.drive();
      }, 600);
    }
  }, []);

  return (
    <style>{`
      /* Mapeamento EXATO do seu index.css */
      .easyfinance-custom-tour {
        background-color: hsl(222 47% 9%) !important; /* --card */
        border: 1px solid hsl(222 30% 16%) !important; /* --border */
        color: hsl(210 40% 96%) !important; /* --foreground */
        font-family: 'Inter', ui-sans-serif, system-ui, sans-serif !important; /* --font-body */
        border-radius: 0.75rem !important; /* --radius */
        padding: 24px !important;
        max-width: 340px !important;
        box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.5) !important;
        /* Adiciona um leve desfoque no fundo para dar destaque ao Card de Introdução */
        backdrop-filter: blur(8px) !important;
      }
      
      .driver-popover-title {
        font-family: 'Space Grotesk', ui-sans-serif, system-ui, sans-serif !important; /* --font-display */
        font-weight: 600 !important;
        font-size: 1.125rem !important;
        color: hsl(210 40% 96%) !important; /* --foreground */
        margin-bottom: 8px !important;
      }
      
      .driver-popover-description {
        color: hsl(215 20% 55%) !important; /* --muted-foreground */
        font-size: 0.875rem !important;
        line-height: 1.5 !important;
        margin-bottom: 20px !important;
        font-weight: 400 !important;
      }
      
      /* Ocultar elementos desnecessários */
      .driver-popover-close-btn,
      .driver-popover-progress-text {
        display: none !important;
      }

      /* Disposição dos botões */
      .driver-popover-footer {
        display: flex !important;
        justify-content: flex-end !important;
        gap: 12px !important;
        margin-top: 16px !important;
      }

      /* Botão Primário (Avançar/Concluir) - Usando seu verde esmeralda */
      .driver-popover-next-btn {
        background-color: hsl(160 84% 39%) !important; /* --primary */
        color: hsl(222 47% 6%) !important; /* --primary-foreground */
        font-family: 'Inter', sans-serif !important;
        font-weight: 600 !important;
        font-size: 0.875rem !important;
        padding: 8px 16px !important;
        border: none !important;
        text-shadow: none !important;
        border-radius: 0.5rem !important;
        transition: opacity 0.2s !important;
      }
      .driver-popover-next-btn:hover {
        opacity: 0.9 !important;
      }

      /* Botão Secundário (Voltar) */
      .driver-popover-prev-btn {
        background-color: hsl(222 30% 14%) !important; /* --secondary */
        color: hsl(210 40% 90%) !important; /* --secondary-foreground */
        font-family: 'Inter', sans-serif !important;
        font-weight: 500 !important;
        font-size: 0.875rem !important;
        padding: 8px 16px !important;
        border: 1px solid hsl(222 30% 16%) !important; /* --border */
        text-shadow: none !important;
        border-radius: 0.5rem !important;
        transition: background-color 0.2s !important;
      }
      .driver-popover-prev-btn:hover {
        background-color: hsl(222 30% 20%) !important;
      }

      /* Ajuste das setinhas do popover para baterem com o fundo do card */
      .driver-popover-arrow-side-left { border-left-color: hsl(222 47% 9%) !important; }
      .driver-popover-arrow-side-right { border-right-color: hsl(222 47% 9%) !important; }
      .driver-popover-arrow-side-top { border-top-color: hsl(222 47% 9%) !important; }
      .driver-popover-arrow-side-bottom { border-bottom-color: hsl(222 47% 9%) !important; }
      
      /* Forçar a aplicação do backdrop no overlay principal criado pela biblioteca */
      div#driver-page-overlay {
          backdrop-filter: blur(4px);
      }
    `}</style>
  );
}
{
  "name": "BehavioralProfile",
  "type": "object",
  "properties": {
    "user_id": {
      "type": "string",
      "description": "ID do usu\u00e1rio dono do perfil"
    },
    "profile_type": {
      "type": "string",
      "enum": [
        "impulsive_spender",
        "anxious_saver",
        "strategic_investor",
        "balanced"
      ],
      "description": "Tipo de perfil financeiro comportamental"
    },
    "score_impulsive": {
      "type": "number",
      "description": "Pontua\u00e7\u00e3o para Gastador Impulsivo"
    },
    "score_anxious": {
      "type": "number",
      "description": "Pontua\u00e7\u00e3o para Poupador Ansioso"
    },
    "score_investor": {
      "type": "number",
      "description": "Pontua\u00e7\u00e3o para Investidor Estrat\u00e9gico"
    },
    "score_balanced": {
      "type": "number",
      "description": "Pontua\u00e7\u00e3o para Equilibrado"
    },
    "answers": {
      "type": "array",
      "items": {
        "type": "number"
      },
      "description": "Respostas do question\u00e1rio (\u00edndice da op\u00e7\u00e3o escolhida)"
    },
    "completed_at": {
      "type": "string",
      "format": "date",
      "description": "Data de conclus\u00e3o"
    }
  },
  "required": [
    "user_id",
    "profile_type"
  ]
}
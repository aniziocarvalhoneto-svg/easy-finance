{
  "name": "CreditCard",
  "type": "object",
  "properties": {
    "name": {
      "type": "string",
      "description": "Nome do cart\u00e3o (ex: Nubank, Ita\u00fa Visa)"
    },
    "limit_amount": {
      "type": "number",
      "description": "Limite total do cart\u00e3o"
    },
    "used_amount": {
      "type": "number",
      "default": 0,
      "description": "Valor utilizado no m\u00eas atual"
    },
    "closing_day": {
      "type": "number",
      "description": "Dia de fechamento da fatura"
    },
    "due_day": {
      "type": "number",
      "description": "Dia de vencimento da fatura"
    },
    "color": {
      "type": "string",
      "description": "Cor para identifica\u00e7\u00e3o visual"
    },
    "last_four": {
      "type": "string",
      "description": "\u00daltimos 4 d\u00edgitos do cart\u00e3o"
    }
  },
  "required": [
    "name",
    "limit_amount",
    "closing_day",
    "due_day"
  ]
}
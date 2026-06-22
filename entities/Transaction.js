{
  "name": "Transaction",
  "type": "object",
  "properties": {
    "description": {
      "type": "string",
      "description": "Description of the transaction"
    },
    "amount": {
      "type": "number",
      "description": "Transaction amount (positive for income, negative for expense)"
    },
    "type": {
      "type": "string",
      "enum": [
        "income",
        "expense"
      ],
      "description": "Type of transaction"
    },
    "category": {
      "type": "string",
      "description": "Category of the transaction"
    },
    "date": {
      "type": "string",
      "format": "date",
      "description": "Date of the transaction"
    },
    "payment_method": {
      "type": "string",
      "enum": [
        "cash",
        "debit_card",
        "credit_card",
        "pix",
        "transfer",
        "other"
      ],
      "default": "other",
      "description": "Payment method used"
    },
    "credit_card_id": {
      "type": "string",
      "description": "ID do cart\u00e3o de cr\u00e9dito (se pago com cart\u00e3o cadastrado)"
    },
    "tags": {
      "type": "array",
      "items": {
        "type": "string"
      },
      "description": "Custom tags for grouping transactions (e.g. #ViagemBahia)"
    },
    "notes": {
      "type": "string",
      "description": "Additional notes"
    },
    "is_recurring": {
      "type": "boolean",
      "default": false,
      "description": "Whether the transaction recurs"
    }
  },
  "required": [
    "description",
    "amount",
    "type",
    "category",
    "date"
  ]
}
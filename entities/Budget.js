{
  "name": "Budget",
  "type": "object",
  "properties": {
    "category": {
      "type": "string",
      "description": "Budget category"
    },
    "limit_amount": {
      "type": "number",
      "description": "Monthly budget limit"
    },
    "month": {
      "type": "string",
      "description": "Month in YYYY-MM format"
    },
    "color": {
      "type": "string",
      "description": "Color for display"
    }
  },
  "required": [
    "category",
    "limit_amount",
    "month"
  ]
}
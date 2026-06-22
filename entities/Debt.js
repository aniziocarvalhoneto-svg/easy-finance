{
  "name": "Debt",
  "type": "object",
  "properties": {
    "creditor": {
      "type": "string",
      "description": "Name of creditor"
    },
    "total_amount": {
      "type": "number",
      "description": "Total debt amount"
    },
    "remaining_amount": {
      "type": "number",
      "description": "Remaining amount to pay"
    },
    "monthly_payment": {
      "type": "number",
      "description": "Monthly payment amount"
    },
    "interest_rate": {
      "type": "number",
      "description": "Annual interest rate percentage"
    },
    "due_day": {
      "type": "number",
      "description": "Day of month payment is due"
    },
    "start_date": {
      "type": "string",
      "format": "date"
    },
    "end_date": {
      "type": "string",
      "format": "date"
    },
    "status": {
      "type": "string",
      "enum": [
        "active",
        "paid_off",
        "overdue"
      ],
      "default": "active"
    }
  },
  "required": [
    "creditor",
    "total_amount",
    "remaining_amount",
    "monthly_payment"
  ]
}
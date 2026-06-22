{
  "name": "Goal",
  "type": "object",
  "properties": {
    "title": {
      "type": "string",
      "description": "Goal title"
    },
    "target_amount": {
      "type": "number",
      "description": "Target amount to save"
    },
    "current_amount": {
      "type": "number",
      "default": 0,
      "description": "Current saved amount"
    },
    "deadline": {
      "type": "string",
      "format": "date",
      "description": "Target deadline"
    },
    "timeframe": {
      "type": "string",
      "enum": [
        "short",
        "medium",
        "long"
      ],
      "description": "Goal timeframe"
    },
    "icon": {
      "type": "string",
      "description": "Icon name for display"
    },
    "status": {
      "type": "string",
      "enum": [
        "active",
        "completed",
        "paused"
      ],
      "default": "active"
    }
  },
  "required": [
    "title",
    "target_amount",
    "deadline",
    "timeframe"
  ]
}
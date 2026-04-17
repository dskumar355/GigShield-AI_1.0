from datetime import datetime
from bson import ObjectId


def to_string_id(value):
    if isinstance(value, ObjectId):
        return str(value)
    return value


def serialize_doc(doc: dict | None) -> dict | None:
    if not doc:
        return None
    output = {}
    for key, value in doc.items():
        if key == '_id':
            output['id'] = str(value)
        elif isinstance(value, ObjectId):
            output[key] = str(value)
        elif isinstance(value, datetime):
            output[key] = value.isoformat()
        else:
            output[key] = value
    return output

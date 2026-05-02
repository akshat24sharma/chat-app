const MESSAGE_SCHEMAS = {
    chat: {
        required: ['username', 'message'],
        optional: []
    },
    join: {
        required: ['username'],
        optional: []
    },
    leave: {
        required: ['username'],
        optional: []
    },
    private_message: {
        required: ['to', 'from', 'message'],
        optional: []
    }
}

export function validateMessage(message){
    const {type, data} = message
    if(!MESSAGE_SCHEMAS[type]){
        throw new Error("Unknown message type : " + type);
    }
    const schema = MESSAGE_SCHEMAS[type];

    for(const field of schema.required){
        if(!data || !data[field]){
            throw new Error(`Missing required field '${field}' for message type '${type}'`);
        }
    }
}
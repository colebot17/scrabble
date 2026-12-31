export class FieldError extends Error {
    constructor(msg, field) {
        super(msg);
        this.name = "FieldError";
        this.field = field;
    }
}
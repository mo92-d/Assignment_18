
import{ z }from 'zod'

export const generalValidationFields = {
    email: z.email(),
    password: z.string()
        .regex(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*\W).{8,16}$/, { error: "weak password" }),
    phone: z.string({ error: "Phone is required" })
        .regex(/^(01|00201|\+201)[0-25]\d{8}$/),
    username: z.string({ error: "username is mandatory" })
        .min(2, { error: "min is 2 char" })
        .max(25, { error: "max is 25 char" }),
    confirmPassword: z.string(),
    otp: z.string({ error: "otp is required" }).regex(/^\d{6}$/),

}

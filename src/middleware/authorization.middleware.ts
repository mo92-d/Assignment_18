import { type Request, type Response, type NextFunction } from "express"
import { RoleEnum} from "../common/enum"
import { ForbiddenException } from "../common/exceptions"

export const authorization = (accessRoles: RoleEnum[]) => {
    return async (req: Request, res: Response, next: NextFunction) => {
        if (!accessRoles.includes(req.user!.role)) {
            throw new ForbiddenException('Not allowed account')
        }
        next()
    }
}
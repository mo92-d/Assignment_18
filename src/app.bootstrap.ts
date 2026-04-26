import express from 'express'
import { authRouter, userRouter } from './modules';
import { globalErrorHandler } from './middleware';
import { PORT } from './config/config';
import connectDB from './DB/connection.db';
import cors from 'cors'
import { redisService } from './common/service';
import { UserModel } from './DB/model/user.model';
import { GenderEnum, ProviderEnum } from './common/enum';
export const bootstrap = async (): Promise<void> => {
    const app: express.Express = express();

    app.use(express.json(), cors())
    app.get('/', (req: express.Request, res: express.Response, next: express.NextFunction): express.Response => {
        return res.status(200).json({ message: "Landing page" })
    })

    // application routing
    app.use('/auth', authRouter)
    app.use('/user', userRouter)
    app.get('/*dummy', (req: express.Request, res: express.Response, next: express.NextFunction): express.Response => {
        return res.status(404).json({ message: "Invalid application routing" })
    })
    // application-error
    app.use(globalErrorHandler)

    await connectDB()
    await redisService.connect()
    
    app.listen(PORT, () => {
        console.log(`Server is running on port ${PORT} ✌`);

    })
    console.log("Application bootstrapped successfully");
}

export default bootstrap
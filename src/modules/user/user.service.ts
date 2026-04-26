import { HydratedDocument, Types } from "mongoose"
import { redisService, RedisService, TokenService } from "../../common/service"
import { IUser } from "../../common/interfaces"
import { compareHash, generateHash } from "../../common/utils/security"
import { BadRequestException, ConflictException, NotFoundException } from "../../common/exceptions"
import { LogoutEnum } from "../../common/enum"
import { ACCESS_TOKEN_EXPIRES_IN, REFRESH_TOKEN_EXPIRES_IN } from "../../config/config"
import { ILoginResponse } from "../auth/auth.entity"
import { UserRepository } from "../../DB/repository"



export class UserService {
  private readonly userRepository: UserRepository
  private readonly redis: RedisService
  private readonly tokenService: TokenService
  constructor() {
    this.userRepository = new UserRepository()
    this.tokenService = new TokenService()
    this.redis = redisService
  }

  async profile(user: HydratedDocument<IUser>): Promise<any> {
    return user.toJSON()
  }

  async updatePassword({ oldPassword, password }: { oldPassword: string, password: string }, user: HydratedDocument<IUser>, issuer: string): Promise<ILoginResponse> {
    if (!await compareHash({ plaintext: oldPassword, cipherText: user.password })) {
      throw new ConflictException('Invalid ola password');
    }
    for (const hash of user.oldPasswords) {
      if (await compareHash({ plaintext: password, cipherText: hash as string })) {
        throw new ConflictException('Sorry this password is weak you have already used it before!! ');
      }
    }
    user.oldPasswords.push(user.password)

    user.password = await generateHash({ plaintext: password });
    user.changeCredentialsTime = new Date();
    await user.save()

    await this.redis.deleteKey(await this.redis.keys(this.redis.baseRevokeTokenKey(user._id)));

    return this.tokenService.createLoginCredentials(user, issuer)

  }


  async softDelete(user: HydratedDocument<IUser>): Promise<HydratedDocument<IUser> | null> {
    const deleted = await this.userRepository.findOneAndUpdate({
      filter: {
        _id: user._id
      },
      update: {
        deletedAt: new Date()
      },

    })
    return deleted;

  }
  async hardDelete(user: HydratedDocument<IUser>): Promise<void> {

    await this.userRepository.deleteOne({
      filter: {
        _id: user._id,
      }
    })
  }

  async logout({ flag }: { flag: LogoutEnum }, user: HydratedDocument<IUser>, { jti, iat, sub }: { jti: string, iat: number, sub: string }): Promise<number> {
    let status = 200;
    switch (flag) {
      case LogoutEnum.ALL:
        user.changeCredentialsTime = new Date()
        await user.save();
        await this.redis.deleteKey(await this.redis.keys(this.redis.baseRevokeTokenKey(sub)))
        break;

      default:
        await this.tokenService.createRevokeToken({
          userId: sub,
          jti,
          ttl: iat + REFRESH_TOKEN_EXPIRES_IN
        })
        status = 201
        break;
    }

    return status
  }

  async rotateToken(user: HydratedDocument<IUser>, { sub, jti, iat }: { jti: string, iat: number, sub: string }, issuer: string): Promise<ILoginResponse> {
    if ((iat + ACCESS_TOKEN_EXPIRES_IN) * 1000 >= Date.now() + (30000)) {
      throw new ConflictException('Current access token still valid')
    }
    await this.tokenService.createRevokeToken({
      userId: sub,
      jti,
      ttl: iat + REFRESH_TOKEN_EXPIRES_IN
    })
    return await this.tokenService.createLoginCredentials(user, issuer)
  }
}

export default new UserService()

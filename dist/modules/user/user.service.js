"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.UserService = void 0;
const service_1 = require("../../common/service");
const security_1 = require("../../common/utils/security");
const exceptions_1 = require("../../common/exceptions");
const enum_1 = require("../../common/enum");
const config_1 = require("../../config/config");
const repository_1 = require("../../DB/repository");
class UserService {
    userRepository;
    redis;
    tokenService;
    constructor() {
        this.userRepository = new repository_1.UserRepository();
        this.tokenService = new service_1.TokenService();
        this.redis = service_1.redisService;
    }
    async profile(user) {
        return user.toJSON();
    }
    async updatePassword({ oldPassword, password }, user, issuer) {
        if (!await (0, security_1.compareHash)({ plaintext: oldPassword, cipherText: user.password })) {
            throw new exceptions_1.ConflictException('Invalid ola password');
        }
        for (const hash of user.oldPasswords) {
            if (await (0, security_1.compareHash)({ plaintext: password, cipherText: hash })) {
                throw new exceptions_1.ConflictException('Sorry this password is weak you have already used it before!! ');
            }
        }
        user.oldPasswords.push(user.password);
        user.password = await (0, security_1.generateHash)({ plaintext: password });
        user.changeCredentialsTime = new Date();
        await user.save();
        await this.redis.deleteKey(await this.redis.keys(this.redis.baseRevokeTokenKey(user._id)));
        return this.tokenService.createLoginCredentials(user, issuer);
    }
    async softDelete(user) {
        const deleted = await this.userRepository.findOneAndUpdate({
            filter: {
                _id: user._id
            },
            update: {
                deletedAt: new Date()
            },
        });
        return deleted;
    }
    async hardDelete(user) {
        await this.userRepository.deleteOne({
            filter: {
                _id: user._id,
            }
        });
    }
    async logout({ flag }, user, { jti, iat, sub }) {
        let status = 200;
        switch (flag) {
            case enum_1.LogoutEnum.ALL:
                user.changeCredentialsTime = new Date();
                await user.save();
                await this.redis.deleteKey(await this.redis.keys(this.redis.baseRevokeTokenKey(sub)));
                break;
            default:
                await this.tokenService.createRevokeToken({
                    userId: sub,
                    jti,
                    ttl: iat + config_1.REFRESH_TOKEN_EXPIRES_IN
                });
                status = 201;
                break;
        }
        return status;
    }
    async rotateToken(user, { sub, jti, iat }, issuer) {
        if ((iat + config_1.ACCESS_TOKEN_EXPIRES_IN) * 1000 >= Date.now() + (30000)) {
            throw new exceptions_1.ConflictException('Current access token still valid');
        }
        await this.tokenService.createRevokeToken({
            userId: sub,
            jti,
            ttl: iat + config_1.REFRESH_TOKEN_EXPIRES_IN
        });
        return await this.tokenService.createLoginCredentials(user, issuer);
    }
}
exports.UserService = UserService;
exports.default = new UserService();

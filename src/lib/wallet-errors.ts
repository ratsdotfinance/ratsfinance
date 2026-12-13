import { BaseError, UserRejectedRequestError } from "viem"

export function isUserRejection(error: unknown) {
  return error instanceof BaseError && error.walk((cause) => cause instanceof UserRejectedRequestError) !== null
}

export function shortErrorMessage(error: unknown) {
  return error instanceof BaseError ? error.shortMessage : String(error)
}

import { UserController } from "./users.controller.js";
import express from 'express'
const router = express.Router()
router.get("/",UserController.getAllUsers)
console.log("Users router loaded");

export const UserRouters = router;
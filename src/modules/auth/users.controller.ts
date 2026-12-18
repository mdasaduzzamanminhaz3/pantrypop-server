import { NextFunction, Request, Response } from "express";
import { UserService } from "./users.service.js";

const getAllUsers = (req:Request,res:Response,next:NextFunction)=> {

    try {
        res.status(200).json({
          success:true,
          data:UserService.getAllUsers(),
        });
        
    } catch (error) {
        next(error)
    }
}

export const UserController = {
    getAllUsers,
};
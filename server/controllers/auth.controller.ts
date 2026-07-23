import { Request, Response } from "express";
import bcrypt from "bcrypt";

import User from "../models/User";

import generateToken from "../utils/generateToken";

export const Register = async (req: Request, res: Response) => {

    try {

        

        const { name, email, password } = req.body;

        const existingUser = await User.findOne({ email });

        if (existingUser) {

            return res.status(400).json({

                message: "User already exists"

            });

        }

        const hashedPassword = await bcrypt.hash(password, 10);

        const user = new User({

            name,

            email,

            password: hashedPassword

        });

        await user.save();

        const token = generateToken(user._id.toString());

        res.status(201).json({

            success: true,

            token,

            user

        });

    }

    catch (err) {

        res.status(500).json({

            message: "Server Error",
            error: err,

        });

    }

};




export const Login = async (req: Request, res: Response) => {

    try {

        console.log("Login request body:", req.body); // Debugging line
        const { email, password } = req.body;

        const user = await User.findOne({ email });

        if (!user) {

            return res.status(404).json({

                message: "User not found"

            });

        }

        const match = await bcrypt.compare(password, user.password);

        if (!match) {

            return res.status(401).json({

                message: "Invalid Credentials"

            });

        }

        const token = generateToken(user._id.toString());

        res.status(200).json({

            success: true,

            token,

            user

        });

    }

    catch (err) {

        res.status(500).json({

            message: "Server Error"

        });

    }

}

export const GetUser = async (req: Request, res: Response) => {

    try {

        const userId = req.user?.id;

        if (!userId) {

            return res.status(401).json({

                message: "Unauthorized"

            });

        }

        const user = await User.findById(userId).select("-password");

        if (!user) {

            return res.status(404).json({

                message: "User not found"

            });

        }

        res.status(200).json({

            success: true,

            user

        });

    }

    catch (err) {

        res.status(500).json({

            message: "Server Error"

        });

    }

};
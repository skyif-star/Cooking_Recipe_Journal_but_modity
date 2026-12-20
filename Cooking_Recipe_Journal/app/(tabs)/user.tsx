import { useState } from 'react';
import SignIn from '../screens/SignIn';
import Register from '../screens/Register';
import ForgotPassword from '../screens/ForgotPassword';
import OTP from '../screens/OTP'
import Profile from '../screens/Profile'

import { Box } from "@/components/ui/box"

export default function User() {
    const [currentComponent, setCurrentComponent] = useState("SignIn")

    return (
        <Box className="flex-1 p-8 bg-white">
            {
                currentComponent === "SignIn" ?
                    (<SignIn setCurrentComponent={setCurrentComponent}/>)
                    : undefined
            }
            {
                currentComponent === "Register" ?
                    (<Register setCurrentComponent={setCurrentComponent}/>)
                    : undefined
            }
            {
                currentComponent === "ForgotPassword" ?
                    (<ForgotPassword setCurrentComponent={setCurrentComponent} />)
                    : undefined
            }
            {
                currentComponent === "OTP" ?
                    (<OTP setCurrentComponent={setCurrentComponent} />)
                    : undefined
            }
            {
                currentComponent === "Profile" ?
                    (<Profile setCurrentComponent={setCurrentComponent} />)
                    : undefined
            }
        </Box>

    );
}

import axios from 'axios';

export const UserHelper = {
    loginUser
}

async function loginUser(email: string, password: string): Promise<any> {
    let data = JSON.stringify({
        email: email,
        password: password,
    });

    let config = {
        method: 'post',
        maxBodyLength: Infinity,
        url: 'http://127.0.0.1:5000/users/login',
        headers: {
            'Content-Type': 'application/json',
        },
        data: data,
    };

    try {
        const response = await axios.request(config);
        return response.data; 
    } catch (error : any) {
        return { success: "false", message: error.message }; 
    }
}
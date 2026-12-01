"use client";
import { createContext, useState, useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { logoutUser } from "@/lib/api/auth";

export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
    const [user, setUser] = useState(null);
    const [token, setToken] = useState(null);
    const [isLoading, setIsLoading] = useState(true);
    const queryClient = useQueryClient();

    // On mount, restore auth state from localStorage
    useEffect(() => {
        try {
            const savedToken = localStorage.getItem("token");
            const savedUser = localStorage.getItem("user");
            if (savedToken && savedUser) {
                setToken(savedToken);
                setUser(JSON.parse(savedUser));
            }
        } catch (err) {
            console.error("Failed to restore auth session from storage:", err);
        } finally {
            setIsLoading(false);
        }
    }, []);

    function login(user, token) {
        queryClient.clear();
        localStorage.setItem("token", token);
        localStorage.setItem("user", JSON.stringify(user));
        setUser(user);
        setToken(token);
        setIsLoading(false);
    }

    async function logout() {
        try {
            await logoutUser();
        }
        catch {
            // Even if the API call fails, clear local state
        }
        queryClient.clear();
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        setUser(null);
        setToken(null);
        setIsLoading(false);
    }

    return (<AuthContext.Provider value={{
        user,
        token,
        isAuthenticated: !!token,
        isLoading,
        login,
        logout,
    }}>
        {children}
    </AuthContext.Provider>);
}

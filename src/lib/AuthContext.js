'use client';
import { createContext, useContext, useState, useEffect } from 'react';
import { supabase } from '@/lib/supabaseClient';

const AuthContext = createContext({
    user: null,
    loading: true,
    credits: 3,
    signIn: async () => { },
    signUp: async () => { },
    signInWithGoogle: async () => { },
    signOut: async () => { },
    decrementCredit: () => { },
});

export function AuthProvider({ children }) {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);
    const [credits, setCredits] = useState(3); // 무료 3회

    useEffect(() => {
        if (!supabase) {
            setLoading(false);
            return;
        }

        // 현재 세션 확인
        supabase.auth.getSession().then(({ data: { session } }) => {
            setUser(session?.user ?? null);
            if (session?.user) {
                loadCredits(session.user.id);
            }
            setLoading(false);
        });

        // 인증 상태 변화 구독
        const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
            setUser(session?.user ?? null);
            if (session?.user) {
                loadCredits(session.user.id);
            } else {
                setCredits(3);
            }
        });

        return () => subscription.unsubscribe();
    }, []);

    const loadCredits = async (userId) => {
        if (!supabase) return;
        try {
            const { data } = await supabase
                .from('user_credits')
                .select('remaining_credits')
                .eq('user_id', userId)
                .single();

            if (data) {
                setCredits(data.remaining_credits);
            } else {
                // 신규 사용자 → 무료 3회 할당
                await supabase.from('user_credits').insert({
                    user_id: userId,
                    remaining_credits: 3,
                    plan: 'free',
                });
                setCredits(3);
            }
        } catch {
            setCredits(3);
        }
    };

    const decrementCredit = async () => {
        const newCredits = Math.max(0, credits - 1);
        setCredits(newCredits);

        if (supabase && user) {
            await supabase
                .from('user_credits')
                .update({ remaining_credits: newCredits })
                .eq('user_id', user.id);
        }

        // 로컬 스토리지 폴백 (비로그인 사용자)
        if (!user) {
            localStorage.setItem('whistle-credits', String(newCredits));
        }

        return newCredits;
    };

    const signIn = async (email, password) => {
        if (!supabase) throw new Error('인증 서비스를 사용할 수 없습니다.');
        const { data, error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        return data;
    };

    const signUp = async (email, password) => {
        if (!supabase) throw new Error('인증 서비스를 사용할 수 없습니다.');
        const { data, error } = await supabase.auth.signUp({ email, password });
        if (error) throw error;
        return data;
    };

    const signInWithGoogle = async () => {
        if (!supabase) throw new Error('인증 서비스를 사용할 수 없습니다.');
        const { data, error } = await supabase.auth.signInWithOAuth({
            provider: 'google',
            options: { redirectTo: `${window.location.origin}/` },
        });
        if (error) throw error;
        return data;
    };

    const signOut = async () => {
        if (!supabase) return;
        await supabase.auth.signOut();
        setUser(null);
        setCredits(3);
    };

    return (
        <AuthContext.Provider value={{ user, loading, credits, signIn, signUp, signInWithGoogle, signOut, decrementCredit }}>
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    return useContext(AuthContext);
}

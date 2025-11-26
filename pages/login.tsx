import { useState } from 'react';
import { useRouter } from 'next/router';
import Head from 'next/head';
import styles from '../styles/Login.module.css';

export default function Login() {
    const [isSignup, setIsSignup] = useState(false);
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [email, setEmail] = useState('');
    const [fullName, setFullName] = useState('');
    const [error, setError] = useState('');
    const router = useRouter();

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');

        try {
            if (isSignup) {
                // Handle signup
                const res = await fetch('/api/auth/signup', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify({ email, fullName, username, password }),
                });

                if (res.ok) {
                    const user = await res.json();
                    // Store user in localStorage
                    localStorage.setItem('user', JSON.stringify(user));
                    console.log('Signed up as:', user);
                    router.push('/');
                } else {
                    const data = await res.json();
                    setError(data.error || 'Signup failed');
                }
            } else {
                // Handle login
                const res = await fetch('/api/auth/login', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify({ username, password }),
                });

                if (res.ok) {
                    const user = await res.json();
                    // Store user in localStorage
                    localStorage.setItem('user', JSON.stringify(user));
                    console.log('Logged in as:', user);
                    router.push('/');
                } else {
                    const data = await res.json();
                    setError(data.error || 'Login failed');
                }
            }
        } catch (err) {
            setError('An error occurred');
        }
    };

    const toggleMode = () => {
        setIsSignup(!isSignup);
        setError('');
        setEmail('');
        setFullName('');
        setUsername('');
        setPassword('');
    };

    const isFormValid = isSignup
        ? email && fullName && username && password
        : username && password;

    return (
        <>
            <Head>
                <title>{isSignup ? 'Sign up' : 'Login'} • Instagram</title>
                <link rel="preconnect" href="https://fonts.googleapis.com" />
                <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
                <link href="https://fonts.googleapis.com/css2?family=Lobster+Two:wght@400;700&family=Pacifico&display=swap" rel="stylesheet" />
            </Head>
            <div className={styles.container}>
                <div className={styles.loginBox}>
                    <h1 className={styles.logo}>Instagram</h1>
                    {isSignup && (
                        <p className={styles.signupText}>
                            Sign up to see photos and videos from your friends.
                        </p>
                    )}
                    <form onSubmit={handleSubmit} className={styles.form}>
                        {isSignup && (
                            <>
                                <input
                                    type="email"
                                    placeholder="Email"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    className={styles.input}
                                />
                                <input
                                    type="text"
                                    placeholder="Full Name"
                                    value={fullName}
                                    onChange={(e) => setFullName(e.target.value)}
                                    className={styles.input}
                                />
                            </>
                        )}
                        <input
                            type="text"
                            placeholder={isSignup ? "Username" : "Phone number, username, or email"}
                            value={username}
                            onChange={(e) => setUsername(e.target.value)}
                            className={styles.input}
                        />
                        <input
                            type="password"
                            placeholder="Password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            className={styles.input}
                        />
                        <button type="submit" className={styles.button} disabled={!isFormValid}>
                            {isSignup ? 'Sign up' : 'Log In'}
                        </button>
                    </form>
                    {error && <p className={styles.error}>{error}</p>}
                    {!isSignup && (
                        <>
                            <div className={styles.divider}>
                                <div className={styles.line}></div>
                                <div className={styles.or}>OR</div>
                                <div className={styles.line}></div>
                            </div>
                            <div className={styles.facebookLogin}>
                                <span className={styles.facebookIcon}>f</span>
                                Log in with Facebook
                            </div>
                            <a href="#" className={styles.forgotPassword}>Forgot password?</a>
                        </>
                    )}
                    {isSignup && (
                        <p className={styles.terms}>
                            By signing up, you agree to our Terms, Data Policy and Cookies Policy.
                        </p>
                    )}
                </div>
                <div className={styles.signupBox}>
                    <p>
                        {isSignup ? 'Have an account? ' : "Don't have an account? "}
                        <a href="#" className={styles.signupLink} onClick={(e) => { e.preventDefault(); toggleMode(); }}>
                            {isSignup ? 'Log in' : 'Sign up'}
                        </a>
                    </p>
                </div>
            </div>
        </>
    );
}

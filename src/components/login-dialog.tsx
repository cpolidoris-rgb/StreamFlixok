'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from '@/components/ui/dialog';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { useAuth, useFirestore } from '@/firebase/provider';
import { 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword, 
  updateProfile,
  sendPasswordResetEmail,
  GoogleAuthProvider,
  signInWithPopup
} from 'firebase/auth';
import { setDoc, getDoc, doc, serverTimestamp } from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';
import { Loader2 } from 'lucide-react';
import StreamFlixLogo from './streamflix-logo';

const formSchema = z.object({
  username: z.string().optional(),
  email: z.string().email({ message: 'Por favor, introduce un email válido.' }),
  password: z
    .string()
    .min(6, { message: 'La contraseña debe tener al menos 6 caracteres.' }),
});

type AuthMode = 'login' | 'signup';

export default function LoginDialog() {
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<AuthMode>('login');
  const [isLoading, setIsLoading] = useState(false);
  const [isResetting, setIsResetting] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const auth = useAuth();
  const firestore = useFirestore();
  const { toast } = useToast();

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      username: '',
      email: '',
      password: '',
    },
  });

  const toggleMode = () => {
    setMode(prev => (prev === 'login' ? 'signup' : 'login'));
    form.reset();
  };

  async function handleGoogleSignIn() {
    setIsGoogleLoading(true);
    try {
      const provider = new GoogleAuthProvider();
      const result = await signInWithPopup(auth, provider);
      const user = result.user;

      if (user && firestore) {
        const userRef = doc(firestore, 'users', user.uid);
        const snap = await getDoc(userRef);
        if (!snap.exists()) {
          await setDoc(userRef, {
            id: user.uid,
            username: user.displayName || user.email?.split('@')[0] || 'Usuario',
            email: user.email || '',
            joinDate: serverTimestamp(),
            avatarUrl: user.photoURL || '',
            isAdmin: false,
          });
        }
      }

      toast({
        title: '¡Bienvenido!',
        description: `Sesión iniciada como ${user.email || user.displayName}.`,
      });
      setOpen(false);
    } catch (error: any) {
      let msg = 'No se pudo iniciar sesión con Google.';
      if (error.code === 'auth/unauthorized-domain') {
        msg = `Este dominio (${window.location.hostname}) no está autorizado en Firebase Console -> Authentication -> Settings -> Authorized domains.`;
      } else if (error.code === 'auth/operation-not-allowed') {
        msg = 'El acceso con Google no está activado en Firebase Authentication.';
      } else if (error.code === 'auth/popup-closed-by-user') {
        msg = 'Cerraste la ventana de Google antes de completar el ingreso.';
      }
      toast({
        variant: 'destructive',
        title: 'Error con Google',
        description: msg,
      });
    } finally {
      setIsGoogleLoading(false);
    }
  }

  async function handleResetPassword() {
    const email = form.getValues('email')?.trim();
    if (!email || !z.string().email().safeParse(email).success) {
      form.setError('email', { message: 'Ingresa tu email para enviarte el enlace de recuperación.' });
      return;
    }
    setIsResetting(true);
    try {
      await sendPasswordResetEmail(auth, email);
      toast({
        title: 'Solicitud enviada',
        description: `Si ${email} tiene contraseña registrada, recibirás el enlace (revisa Spam). Si usabas Google o nunca creaste contraseña, prueba "Continuar con Google" o "Crear una cuenta nueva".`,
      });
    } catch (error: any) {
      let msg = 'No se pudo enviar el correo de recuperación.';
      if (error.code === 'auth/user-not-found' || error.code === 'auth/invalid-email') {
        msg = 'No encontramos una cuenta válida con ese email.';
      } else if (error.code === 'auth/too-many-requests') {
        msg = 'Demasiados intentos. Espera unos minutos e intenta nuevamente.';
      }
      toast({
        variant: 'destructive',
        title: 'Error al recuperar contraseña',
        description: msg,
      });
    } finally {
      setIsResetting(false);
    }
  }

  async function onSubmit(values: z.infer<typeof formSchema>) {
    setIsLoading(true);
    try {
      if (mode === 'login') {
        await signInWithEmailAndPassword(auth, values.email, values.password);
        toast({
          title: '¡Bienvenido de nuevo!',
          description: 'Has iniciado sesión correctamente.',
        });
      } else {
        if (!values.username) {
          toast({
            variant: 'destructive',
            title: 'Error de registro',
            description: 'El nombre de usuario es obligatorio para registrarse.',
          });
          setIsLoading(false);
          return;
        }

        const userCredential = await createUserWithEmailAndPassword(
          auth,
          values.email,
          values.password
        );
        const user = userCredential.user;

        if (user && firestore) {
          await updateProfile(user, { displayName: values.username });
          await setDoc(doc(firestore, 'users', user.uid), {
            id: user.uid,
            username: values.username,
            email: values.email,
            joinDate: serverTimestamp(),
            avatarUrl: '',
            isAdmin: false,
          });
        }

        toast({
          title: '¡Cuenta creada!',
          description: 'Te has registrado correctamente.',
        });
      }
      setOpen(false);
    } catch (error: any) {
      console.error('Error de autenticación:', error);
      let errorMessage = 'Ocurrió un error. Por favor, inténtalo de nuevo.';
      
      // Manejo específico de credenciales inválidas para evitar bloqueos
      if (error.code === 'auth/invalid-credential' || error.code === 'auth/wrong-password' || error.code === 'auth/user-not-found') {
        errorMessage = 'Credenciales incorrectas. Verifica tu email y contraseña.';
      } else if (error.code === 'auth/email-already-in-use') {
        errorMessage = 'Este email ya está registrado.';
      } else if (error.code === 'auth/weak-password') {
        errorMessage = 'La contraseña es muy débil (mínimo 6 caracteres).';
      }

      toast({
        variant: 'destructive',
        title: mode === 'login' ? 'Error de inicio de sesión' : 'Error de registro',
        description: errorMessage,
      });
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={(val) => {
      setOpen(val);
      if (!val) setMode('login'); 
    }}>
      <DialogTrigger asChild>
        <Button className="h-9 px-4 text-xs font-semibold rounded-lg bg-[#e50914] hover:bg-[#c80812] text-white whitespace-nowrap shrink-0">
          Ingresar
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md border-primary/20 bg-background/95 backdrop-blur-xl">
        <DialogHeader>
          <div className="flex justify-center items-center mb-4">
            <StreamFlixLogo className="w-[200px] h-auto mx-auto" />
          </div>
          <DialogTitle className="text-2xl font-black font-headline text-center uppercase tracking-tighter">
            {mode === 'login' ? 'Ingresar' : 'Crear Cuenta'}
          </DialogTitle>
          <DialogDescription className="text-center font-medium opacity-70">
            {mode === 'login' 
              ? 'Introduce tus credenciales para acceder a StreamFLIX.' 
              : 'Únete a la comunidad de streaming más grande de Argentina.'}
          </DialogDescription>
        </DialogHeader>
        
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5 py-4">
            {mode === 'signup' && (
              <FormField
                control={form.control}
                name="username"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="font-bold uppercase text-[10px] tracking-widest opacity-70">Nombre de usuario</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="TuNombre"
                        {...field}
                        className="bg-white/5 border-white/10"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}
            <FormField
              control={form.control}
              name="email"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="font-bold uppercase text-[10px] tracking-widest opacity-70">Email</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="tu@email.com"
                      {...field}
                      type="email"
                      className="bg-white/5 border-white/10"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="password"
              render={({ field }) => (
                <FormItem>
                  <div className="flex items-center justify-between">
                    <FormLabel className="font-bold uppercase text-[10px] tracking-widest opacity-70">Contraseña</FormLabel>
                    {mode === 'login' && (
                      <button
                        type="button"
                        onClick={handleResetPassword}
                        disabled={isResetting}
                        className="text-[11px] text-zinc-400 hover:text-white transition-colors underline-offset-2 hover:underline disabled:opacity-50"
                      >
                        {isResetting ? 'Enviando...' : '¿Olvidaste tu contraseña?'}
                      </button>
                    )}
                  </div>
                  <FormControl>
                    <Input
                      placeholder="********"
                      {...field}
                      type="password"
                      className="bg-white/5 border-white/10"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <Button type="submit" className="w-full font-black uppercase tracking-widest h-12" disabled={isLoading || isGoogleLoading}>
              {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {mode === 'login' ? 'Entrar' : 'Registrarme'}
            </Button>

            <div className="relative flex items-center py-1">
              <div className="flex-grow border-t border-white/10" />
              <span className="mx-3 text-[10px] uppercase tracking-widest text-zinc-500 font-bold">o</span>
              <div className="flex-grow border-t border-white/10" />
            </div>

            <Button
              type="button"
              variant="outline"
              onClick={handleGoogleSignIn}
              disabled={isLoading || isGoogleLoading}
              className="w-full h-11 bg-white/5 hover:bg-white/10 border-white/15 text-white font-semibold text-xs"
            >
              {isGoogleLoading ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <svg className="mr-2 h-4 w-4" viewBox="0 0 24 24">
                  <path fill="#EA4335" d="M12 5c1.617 0 3.063.556 4.205 1.646l3.149-3.149C17.448 1.72 14.959 1 12 1 7.392 1 3.413 3.643 1.491 7.496l3.669 2.848C6.029 7.213 8.768 5 12 5z" />
                  <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58l3.71 2.88c2.17-2 3.71-4.94 3.71-8.7z" />
                  <path fill="#FBBC05" d="M5.16 14.656A6.99 6.99 0 0 1 4.78 12c0-.922.16-1.815.38-2.656L1.49 6.496A11.96 11.96 0 0 0 0 12c0 1.933.462 3.76 1.49 5.504l3.67-2.848z" />
                  <path fill="#34A853" d="M12 23c3.24 0 5.956-1.073 7.941-2.905l-3.71-2.88c-1.073.72-2.447 1.145-4.231 1.145-3.232 0-5.971-2.213-6.84-5.344L1.49 15.864C3.413 19.717 7.392 23 12 23z" />
                </svg>
              )}
              Continuar con Google
            </Button>
          </form>
        </Form>

        <DialogFooter className="flex flex-col items-center sm:justify-center border-t border-white/5 pt-6 gap-4">
          <div className="text-center space-y-2">
            <p className="text-xs text-muted-foreground font-medium">
              {mode === 'login' ? '¿No tienes una cuenta todavía?' : '¿Ya tienes una cuenta?'}
            </p>
            <Button 
              variant="link" 
              onClick={toggleMode} 
              className="text-primary font-black uppercase text-[10px] tracking-widest h-auto p-0 hover:no-underline"
            >
              {mode === 'login' ? 'Crear una cuenta nueva' : 'Ingresar con mi cuenta'}
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

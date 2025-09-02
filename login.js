import { 
    auth, database, ref, set,
    createUserWithEmailAndPassword, signInWithEmailAndPassword 
} from './firebase-config.js';

// عناصر DOM
const loginTab = document.getElementById('login-tab');
const signupTab = document.getElementById('signup-tab');
const loginForm = document.getElementById('login-form');
const signupForm = document.getElementById('signup-form');
const authMessage = document.getElementById('auth-message');

// تبديل بين علامات التبويب
loginTab.addEventListener('click', () => {
    loginTab.classList.add('active');
    signupTab.classList.remove('active');
    loginForm.classList.add('active');
    signupForm.classList.remove('active');
    clearMessage();
});

signupTab.addEventListener('click', () => {
    signupTab.classList.add('active');
    loginTab.classList.remove('active');
    signupForm.classList.add('active');
    loginForm.classList.remove('active');
    clearMessage();
});

// تسجيل الدخول
loginForm.addEventListener('submit', (e) => {
    e.preventDefault();
    
    const email = document.getElementById('login-email').value;
    const password = document.getElementById('login-password').value;
    
    signInWithEmailAndPassword(auth, email, password)
        .then((userCredential) => {
            // تم تسجيل الدخول بنجاح
            showMessage('تم تسجيل الدخول بنجاح! يتم توجيهك الآن...', 'success');
            setTimeout(() => {
                window.location.href = 'index.html';
            }, 1500);
        })
        .catch((error) => {
            showMessage(getAuthErrorMessage(error.code), 'error');
        });
});

// إنشاء حساب
signupForm.addEventListener('submit', (e) => {
    e.preventDefault();
    
    const name = document.getElementById('signup-name').value;
    const email = document.getElementById('signup-email').value;
    const phone = document.getElementById('signup-phone').value;
    const location = document.getElementById('signup-location').value;
    const password = document.getElementById('signup-password').value;
    const confirmPassword = document.getElementById('signup-confirm-password').value;
    
    // التحقق من تطابق كلمات المرور
    if (password !== confirmPassword) {
        showMessage('كلمات المرور غير متطابقة', 'error');
        return;
    }
    
    createUserWithEmailAndPassword(auth, email, password)
        .then((userCredential) => {
            // تم إنشاء الحساب بنجاح
            const user = userCredential.user;
            
            // حفظ بيانات المستخدم الإضافية في قاعدة البيانات
            set(ref(database, 'users/' + user.uid), {
                name: name,
                email: email,
                phone: phone,
                location: location,
                createdAt: new Date().toISOString()
            });
            
            showMessage('تم إنشاء الحساب بنجاح! يتم توجيهك الآن...', 'success');
            setTimeout(() => {
                window.location.href = 'index.html';
            }, 1500);
        })
        .catch((error) => {
            showMessage(getAuthErrorMessage(error.code), 'error');
        });
});

// عرض الرسائل
function showMessage(message, type) {
    authMessage.textContent = message;
    authMessage.className = 'auth-message ' + type;
}

function clearMessage() {
    authMessage.className = 'auth-message';
    authMessage.textContent = '';
}

// ترجمة رموز أخطاء Firebase
function getAuthErrorMessage(errorCode) {
    switch(errorCode) {
        case 'auth/email-already-in-use':
            return 'البريد الإلكتروني مستخدم بالفعل';
        case 'auth/invalid-email':
            return 'بريد إلكتروني غير صالح';
        case 'auth/operation-not-allowed':
            return 'عملية غير مسموحة';
        case 'auth/weak-password':
            return 'كلمة المرور ضعيفة جداً';
        case 'auth/user-disabled':
            return 'تم تعطيل هذا المستخدم';
        case 'auth/user-not-found':
            return 'لا يوجد حساب مرتبط بهذا البريد الإلكتروني';
        case 'auth/wrong-password':
            return 'كلمة المرور غير صحيحة';
        default:
            return 'حدث خطأ غير متوقع. يرجى المحاولة مرة أخرى';
    }
}
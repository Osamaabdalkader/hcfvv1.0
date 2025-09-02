import { 
    auth, database, storage, ref, set, push, serverTimestamp,
    storageRef, uploadBytesResumable, getDownloadURL,
    onAuthStateChanged, signOut 
} from './firebase-config.js';

// عناصر DOM
const createAdForm = document.getElementById('create-ad-form');
const adImage = document.getElementById('ad-image');
const imagePreview = document.getElementById('image-preview');
const submitBtn = document.getElementById('submit-btn');
const formMessage = document.getElementById('form-message');
const authLink = document.getElementById('auth-link');

// حالة المستخدم
onAuthStateChanged(auth, (user) => {
    if (user) {
        // User is signed in
        authLink.innerHTML = '<i class="fas fa-user"></i> تسجيل الخروج';
        authLink.href = '#';
        authLink.addEventListener('click', (e) => {
            e.preventDefault();
            signOut(auth).then(() => {
                window.location.href = 'index.html';
            }).catch((error) => {
                console.error('Error signing out:', error);
                showMessage('حدث خطأ أثناء تسجيل الخروج', 'error');
            });
        });
    } else {
        // User is signed out, redirect to login
        window.location.href = 'login.html';
    }
});

// معاينة الصورة
adImage.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (file) {
        // التحقق من نوع الملف
        if (!file.type.match('image.*')) {
            showMessage('يرجى اختيار ملف صورة فقط', 'error');
            return;
        }
        
        // التحقق من حجم الملف (5MB كحد أقصى)
        if (file.size > 5 * 1024 * 1024) {
            showMessage('حجم الصورة يجب أن يكون أقل من 5MB', 'error');
            return;
        }
        
        const reader = new FileReader();
        reader.onload = (e) => {
            imagePreview.innerHTML = `<img src="${e.target.result}" alt="معاينة الصورة">`;
            imagePreview.classList.add('has-image');
        };
        reader.readAsDataURL(file);
    }
});

// يمكنك أيضًا النقر على معاينة الصورة لاختيار ملف
imagePreview.addEventListener('click', () => {
    adImage.click();
});

// إنشاء إعلان جديد
createAdForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    // التحقق من تسجيل الدخول
    const user = auth.currentUser;
    if (!user) {
        showMessage('يجب تسجيل الدخول أولاً', 'error');
        setTimeout(() => {
            window.location.href = 'login.html';
        }, 1500);
        return;
    }
    
    // الحصول على قيم الحقول
    const title = document.getElementById('ad-title').value;
    const description = document.getElementById('ad-description').value;
    const price = parseInt(document.getElementById('ad-price').value);
    const type = document.getElementById('ad-type').value;
    const location = document.getElementById('ad-location').value;
    const imageFile = adImage.files[0];
    
    // التحقق من الحقول المطلوبة
    if (!title || !description || !price || !type || !location) {
        showMessage('يرجى ملء جميع الحقول المطلوبة', 'error');
        return;
    }
    
    // تعطيل الزر أثناء التحميل
    submitBtn.disabled = true;
    submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> جاري النشر...';
    
    try {
        let imageUrl = '';
        
        // إذا تم تحميل صورة، قم برفعها إلى Firebase Storage
        if (imageFile) {
            try {
                imageUrl = await uploadImage(imageFile);
            } catch (error) {
                console.error('Error uploading image:', error);
                showMessage('حدث خطأ أثناء رفع الصورة. يرجى المحاولة مرة أخرى.', 'error');
                submitBtn.disabled = false;
                submitBtn.innerHTML = '<i class="fas fa-plus-circle"></i> نشر الإعلان';
                return;
            }
        }
        
        // حفظ بيانات الإعلان في قاعدة البيانات
        const newAdRef = push(ref(database, 'products'));
        await set(newAdRef, {
            title: title,
            description: description,
            price: price,
            type: type,
            location: location,
            imageUrl: imageUrl,
            userId: user.uid,
            createdAt: serverTimestamp(),
            status: "active"
        });
        
        showMessage('تم نشر إعلانك بنجاح!', 'success');
        createAdForm.reset();
        imagePreview.innerHTML = '<i class="fas fa-cloud-upload-alt"></i><p>سيظهر معاينة الصورة هنا</p>';
        imagePreview.classList.remove('has-image');
        
        // الانتقال إلى الصفحة الرئيسية بعد ثانيتين
        setTimeout(() => {
            window.location.href = 'index.html';
        }, 2000);
    } catch (error) {
        console.error('Error creating ad:', error);
        showMessage('حدث خطأ أثناء نشر الإعلان. يرجى المحاولة مرة أخرى.', 'error');
        submitBtn.disabled = false;
        submitBtn.innerHTML = '<i class="fas fa-plus-circle"></i> نشر الإعلان';
    }
});

// رفع الصورة إلى Firebase Storage
async function uploadImage(file) {
    return new Promise((resolve, reject) => {
        const fileExtension = file.name.split('.').pop();
        const storageReference = storageRef(storage, 'products/' + Date.now() + '.' + fileExtension);
        const uploadTask = uploadBytesResumable(storageReference, file);
        
        uploadTask.on('state_changed',
            (snapshot) => {
                // تتبع التقدم
                const progress = (snapshot.bytesTransferred / snapshot.totalBytes) * 100;
                console.log('Upload is ' + progress + '% done');
                submitBtn.innerHTML = `<i class="fas fa-spinner fa-spin"></i> جاري الرفع... ${Math.round(progress)}%`;
            },
            (error) => {
                // معالجة الأخطاء
                reject(error);
            },
            async () => {
                // الرفع مكتمل، الحصول على رابط التنزيل
                try {
                    const downloadURL = await getDownloadURL(uploadTask.snapshot.ref);
                    resolve(downloadURL);
                } catch (error) {
                    reject(error);
                }
            }
        );
    });
}

// عرض الرسائل
function showMessage(message, type) {
    formMessage.textContent = message;
    formMessage.className = 'form-message ' + type;
    
    // إخفاء الرسالة بعد 5 ثوان
    setTimeout(() => {
        formMessage.className = 'form-message';
        formMessage.textContent = '';
    }, 5000);
                     }

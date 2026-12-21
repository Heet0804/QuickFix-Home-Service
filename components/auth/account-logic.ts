import { getBrowserClient } from '../../lib/supabase';
import { CONSTANTS } from '../../lib/constants';

export type SignupRole = 'user' | 'worker';

export type Area = {
    id: number | string;
    name: string;
    lat: number;
    lng: number;
};

export function validateImage(file: File | null): string | null {
    if (!file) return 'Please select an image.';

    const ext = file.name.split('.').pop()?.toLowerCase() || '';

    if (
        !['image/jpeg','image/png'].includes(file.type) ||
        !['jpg','jpeg','png'].includes(ext)
    ) {
        return 'Invalid file format. Only JPG, JPEG and PNG images are allowed.';
    }

    if (file.size === 0) {
        return 'The selected image is empty.';
    }

    if (file.size > 5242880) {
        return 'Image too large. Maximum allowed size is 5MB.';
    }

    return null;
}

export function compressPhoto(file: File): Promise<File> {
    return new Promise(resolve => {
        const image = new Image();
        const reader = new FileReader();

        reader.onerror = () => resolve(file);
        image.onerror = () => resolve(file);

        reader.onload = () => {
            if (typeof reader.result !== 'string') {
                resolve(file);
                return;
            }

            image.onload = () => {
                try {
                    let {width,height} = image;

                    if (width > 1280 || height > 1280) {
                        if (width > height) {
                            height = Math.round(height * 1280 / width);
                            width = 1280;
                        } else {
                            width = Math.round(width * 1280 / height);
                            height = 1280;
                        }
                    }

                    const canvas = document.createElement('canvas');
                    canvas.width = width;
                    canvas.height = height;

                    const ctx = canvas.getContext('2d');

                    if (!ctx) {
                        resolve(file);
                        return;
                    }

                    ctx.drawImage(image,0,0,width,height);

                    canvas.toBlob(blob => {
                        if (!blob) {
                            resolve(file);
                            return;
                        }

                        const compressed = new File(
                            [blob],
                            file.name.replace(/\.\w+$/,'.jpg'),
                            {type:'image/jpeg'}
                        );

                        resolve(compressed.size < file.size ? compressed : file);
                    },'image/jpeg',0.75);
                } catch {
                    resolve(file);
                }
            };

            image.src = reader.result;
        };

        reader.readAsDataURL(file);
    });
}

export async function createOrResume(
    email: string,
    password: string,
    name: string,
    role: SignupRole
): Promise<{uid: string} | {error: string}> {
    const sb = getBrowserClient();

    let response = await sb.auth.signUp({
        email,
        password,
        options:{data:{name,role}}
    });

    const duplicate = !!response.error && (
        response.error.code === 'user_already_exists' ||
        /already registered|already exists/i.test(response.error.message)
    );

    if (duplicate || (!response.error && !response.data.session)) {
        response = await sb.auth.signInWithPassword({email,password});

        if (response.error) {
            return {
                error:'Confirm your email if required, then retry with the same email and password. Existing accounts should sign in.'
            };
        }

        const uid = response.data.user?.id;

        if (!uid || response.data.user?.user_metadata?.role !== role) {
            await sb.auth.signOut({scope:'local'});

            return {
                error:'This account belongs to a different role. Sign in instead.'
            };
        }

        const [admin,user,worker] = await Promise.all([
            sb.from('admins').select('id')
                .eq('auth_user_id',uid).eq('is_active',true).maybeSingle(),
            sb.from('users').select('id').eq('id',uid).maybeSingle(),
            sb.from('workers').select('id').eq('id',uid).maybeSingle()
        ]);

        if (
            admin.error || user.error || worker.error ||
            admin.data || user.data || worker.data
        ) {
            await sb.auth.signOut({scope:'local'});

            return {
                error:'Existing account or account verification unavailable. Sign in instead.'
            };
        }
    }

    if (response.error) {
        return {error:response.error.message};
    }

    const uid = response.data.user?.id;

    if (
        !uid ||
        response.data.session?.user.id !== uid ||
        response.data.user?.user_metadata?.role !== role
    ) {
        if (response.data.session) {
            await sb.auth.signOut({scope:'local'});
        }

        return {error:'Confirm your email and retry registration.'};
    }

    return {uid};
}

export async function saveWorkerImages(
    uid:string,
    doc:File,
    photo:File
) {
    const sb = getBrowserClient();

    const docName =
        'worker_' + uid + '.' + doc.name.split('.').pop()?.toLowerCase();

    const {error:docError} = await sb.storage
        .from('worker-documents')
        .upload(docName,doc,{
            cacheControl:CONSTANTS.STORAGE_UPLOAD_CACHE_CONTROL,
            upsert:true
        });

    if (docError) {
        throw new Error(
            'Document upload failed. Retry using the same email and password.'
        );
    }

    const docUrl = sb.storage
        .from('worker-documents')
        .getPublicUrl(docName).data.publicUrl;

    const compressed = await compressPhoto(photo);

    const photoName =
        'profile_' + uid + '.' + compressed.name.split('.').pop()?.toLowerCase();

    const {error:photoError} = await sb.storage
        .from('worker-photos')
        .upload(photoName,compressed,{
            cacheControl:CONSTANTS.STORAGE_UPLOAD_CACHE_CONTROL,
            upsert:true
        });

    if (photoError) {
        throw new Error(
            'Photo upload failed. Retry using the same email and password.'
        );
    }

    const photoUrl = sb.storage
        .from('worker-photos')
        .getPublicUrl(photoName).data.publicUrl;

    return {docName,docUrl,photoUrl};
}

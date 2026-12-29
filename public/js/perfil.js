import { showCustomAlert } from './ui.js'

const preview = document.getElementById('profile-preview')
const input = document.getElementById('profile-pic-input')
const form = document.getElementById('form-profile-pic')
const button = form.querySelector('button')
const saved = localStorage.getItem('profile_pic_visitante')
preview.src = saved?.startsWith('data:image/png;base64,') ? saved : '/assets/avatar.svg'
button.disabled = true

input.onchange = async () => {
    button.disabled = true
    const file = input.files[0]
    if (!file) return
    try {
        if (file.size > 500 * 1024 || !['image/png','image/jpeg','image/webp'].includes(file.type)) throw Error()
        const photo = await createImageBitmap(file)
        const canvas = document.createElement('canvas')
        canvas.width = canvas.height = 192
        const side = Math.min(photo.width, photo.height)
        canvas.getContext('2d').drawImage(photo, (photo.width-side)/2, (photo.height-side)/2, side, side, 0, 0, 192, 192)
        photo.close()
        preview.src = canvas.toDataURL()
        button.disabled = false
    } catch {
        input.value = ''
        showCustomAlert('Imagem inválida', 'Escolha uma imagem fictícia PNG, JPEG ou WebP de até 500 KB.')
    }
}

form.onsubmit = e => {
    e.preventDefault()
    if (button.disabled) return
    try {
        localStorage.setItem('profile_pic_visitante', preview.src)
        document.querySelector('.user-avatar').style.setProperty('background-image',`url("${preview.src}")`,'important')
        button.disabled = true
        showCustomAlert('Foto atualizada', 'A foto fica apenas neste navegador.')
    } catch {
        showCustomAlert('Não foi possível salvar', 'Confira o espaço e as permissões do navegador.')
    }
}

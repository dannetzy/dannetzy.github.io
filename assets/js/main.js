//made without ai are you proud of me
document.querySelectorAll('.image-zoom').forEach((img) => {
    img.addEventListener('click', () => {
        img.classList.toggle('fullsize');
    });
});

document.querySelectorAll('.preview').forEach((btn) => {
    btn.addEventListener('click', () => {
        //i made this myself first but ai had a cleaner solution so yeah
        const existPrev = document.querySelector('.preview-div');
        const isSameBtn = existPrev && btn.nextElementSibling === existPrev;

        if (existPrev) {
            existPrev.remove();
        }
        if (isSameBtn) {
            return;
        }

        const div = document.createElement('div');
        div.classList.add('preview-div');

        const img = document.createElement('img');
        img.src = 'assets/img/preview/' + btn.dataset.image;
        img.classList.add('preview-image');
        img.alt = 'Preview image';

        div.append(img);
        btn.after(div);
    });
});

document.querySelector('.mt-open-btn').addEventListener('click', () => {
    window.open('https://monkeytype.com/profile/DannnTzy', "_blank", "noopener,noreferrer")
})

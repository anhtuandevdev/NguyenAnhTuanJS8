const nodemailer = require("nodemailer");

// Cấu hình Mailtrap transporter
var transport = nodemailer.createTransport({
    host: "sandbox.smtp.mailtrap.io",
    port: 2525,
    auth: {
        user: "b50c7f0b28c004",
        pass: "80dfd9061d491d"
    }
});

module.exports = {
    sendMail: async function (to, url) {
        await transport.sendMail({
            from: "admin@hehehe.com",
            to: to,
            subject: "reset pass",
            text: "click vo day de doi pass",
            html: `click vo <a href="${url}">day</a> de doi pass`,
        });
    },

    sendRegisMail: async function (to, username, password) {
        await transport.sendMail({
            from: "admin@hehehe.com",
            to: to,
            subject: "Thông tin tài khoản mới",
            text: `Chào ${username}, Username: ${username}, Mật khẩu của bạn là: ${password}`,
            html: `
                <div style="font-family: Arial, sans-serif; line-height: 1.6;">
                    <h2 style="color: #2c3e50;">Chào ${username},</h2>
                    <p>Tài khoản của bạn đã được tạo thành công trên hệ thống.</p>
                    <div style="background-color: #f9f9f9; padding: 15px; border-left: 4px solid #3498db;">
                        <p style="margin: 0;"><strong>Username:</strong> ${username}</p>
                        <p style="margin: 0;"><strong>Mật khẩu:</strong> <span style="color: #e74c3c;">${password}</span></p>
                    </div>
                    <p>Vui lòng đăng nhập và tiến hành đổi mật khẩu để bảo mật tài khoản.</p>
                    <p>Trân trọng,<br>Đội ngũ Admin</p>
                </div>
            `,
        });
    },
};
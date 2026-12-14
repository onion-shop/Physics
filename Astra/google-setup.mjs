import {spawnSync} from 'node:child_process'
if(process.platform!=='win32')throw Error('Для этой настройки нужна Windows')
const setup=`
Add-Type -AssemblyName System.Windows.Forms,System.Drawing,System.Security
$ErrorActionPreference='Stop'
$file=Join-Path $env:LOCALAPPDATA 'AstraPhysics\\client.bin'
if(Test-Path -LiteralPath $file){[Windows.Forms.MessageBox]::Show('Настройки уже сохранены.','Астра') | Out-Null; exit 0}
$form=New-Object Windows.Forms.Form
$form.Text='Астра · Подключение Google'
$form.ClientSize=New-Object Drawing.Size(550,210)
$form.StartPosition='CenterScreen'
$form.FormBorderStyle='FixedDialog'
$form.MaximizeBox=$false
$form.Font=New-Object Drawing.Font('Segoe UI',11)
$label=New-Object Windows.Forms.Label
$label.SetBounds(18,18,515,65)
$label.Text='Скопируй Client secret из Google Cloud для Astra Physics Desktop. Вставь его в поле ниже. Данные будут зашифрованы для текущего пользователя Windows.'
$box=New-Object Windows.Forms.TextBox
$box.SetBounds(18,90,510,35)
$box.UseSystemPasswordChar=$true
$btn=New-Object Windows.Forms.Button
$btn.SetBounds(270,146,258,41)
$btn.Text='Сохранить на этом ПК'
$btn.Add_Click({
 if($box.Text.Trim() -notmatch '^GOCSPX-[a-zA-Z0-9_-]{16,128}$'){$label.Text='Проверь, что скопирован именно Client secret из настроек OAuth.';return}
 $config=@{installed=@{client_id='68302556838-5o6o9kk427odfkjomgotec0ov73lphio.apps.googleusercontent.com';client_secret=$box.Text.Trim()}} | ConvertTo-Json -Compress
 $encrypted=[Security.Cryptography.ProtectedData]::Protect([Text.Encoding]::UTF8.GetBytes($config),$null,'CurrentUser')
 [IO.Directory]::CreateDirectory([IO.Path]::GetDirectoryName($file))|Out-Null
 [IO.File]::WriteAllBytes($file,$encrypted)
 $box.Clear()
 $form.DialogResult='OK'
 $form.Close()
})
$form.AcceptButton=$btn
$form.Controls.AddRange(@($label,$box,$btn))
if($form.ShowDialog() -ne 'OK'){exit 1}
`
const r=spawnSync('powershell.exe',['-NoProfile','-NonInteractive','-EncodedCommand',Buffer.from(setup,'utf16le').toString('base64')],{windowsHide:true,stdio:'ignore'})
if(r.status!==0)process.exit(1)
console.log('Настройки клиента Google сохранены в зашифрованном виде.')

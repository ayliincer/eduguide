Set-ItemProperty -Path 'HKLM:\SOFTWARE\Microsoft\Microsoft SQL Server\MSSQL16.SQLEXPRESS\MSSQLServer\SuperSocketNetLib\Tcp' -Name Enabled -Value 1
Restart-Service -Name 'MSSQL$SQLEXPRESS' -Force
Write-Host "TCP/IP başarıyla aktifleştirildi ve servis yeniden başlatıldı! Bu pencereyi kapatabilirsiniz."
Start-Sleep -Seconds 5

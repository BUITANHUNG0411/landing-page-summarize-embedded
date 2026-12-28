---
status: ai-draft
---
# Chương 07 – SPI software: API, vai trò và hướng dữ liệu

> Bạn sẽ học: các trường cấu hình, bộ API SpiSoftware, hợp đồng buffer và mã kết quả · Cần biết trước: Chương 06 · Đầu vào → Công cụ → Đầu ra: SpiSoftware.h, SpiTypes.h → grep → danh sách API, trạng thái, mã kết quả

Môi trường: Linux

Output thực tế: Fedora, GCC 15.2.0, binutils 2.45. Giá trị và địa chỉ có thể khác trên máy bạn.

## Vì sao cần bước này

Thư viện software có hợp đồng rõ: hàm nào dùng khi nào, buffer nào hợp lệ, mã nào báo lỗi gì.

## Khái niệm cần nắm

| Trường | Giá trị | Ý nghĩa |
|---|---|---|
| Role | MASTER / SLAVE | Tạo clock hay bám clock |
| Direction | TX_ONLY / RX_ONLY / FULL_DUPLEX | API nào được phép |
| Mode | MODE_0..MODE_3 | Cặp CPOL, CPHA |
| BitOrder | MSB / LSB | Bit nào đi trước |
| DelayCycles | > 0 cho master | Số vòng NOP, không phải tốc độ đã hiệu chuẩn |
| TimeoutIterations | > 0 cho slave | Giới hạn polling mỗi cạnh |
| DummyTxData | một byte | Byte phát khi Receive cần TX |

- Direction là quyền dùng API, không biến bus thành một dây. Master Receive vẫn lái MOSI bằng DummyTxData.
- API: ValidateConfig, Init, GetState, Transmit, Receive, TransmitReceive, DeInit (tiền tố `SpiSoftware_`).
- Length 1..65535. Caller cấp buffer đủ Length; không sửa buffer phát khi hàm chạy. Tx, Rx tách biệt hoặc trùng hoàn toàn. Done có thể NULL.
- Sai Direction trả DIRECTION_ERROR trước khi tạo clock. NULL hoặc Length = 0 trả INVALID_ARGUMENT. API blocking; không gọi từ ISR.
- TransferByte: master đổi PA5, slave chờ PA5. Slave đọc GPIO **sau khi phần mềm thấy cạnh**, không chốt đúng tại cạnh.
- Master giữ CS LOW suốt buffer. Slave sau đủ Length vẫn chờ NSS HIGH; thấy clock thêm thì LENGTH_ERROR.
- Slave software cần CPU đang chạy để đuổi theo từng cạnh. DelayCycles = 1000 chỉ là làm chậm minh họa. Bỏ lỡ một chu kỳ có thể không biết.

| Kết quả slave | Tình huống |
|---|---|
| NO_DATA | NSS HIGH hoặc đang chờ bỏ chọn |
| SYNC_ERROR | SCK lệch idle khi bắt đầu |
| ABORTED | NSS lên trước khi đủ clock |
| TIMEOUT | Clock dừng hoặc NSS không kết thúc |
| LENGTH_ERROR | Có clock thêm sau Length |
| OK | Đủ byte và đã thấy NSS HIGH |

- Ví dụ 3 byte mà NSS lên giữa byte 2: Done = 1, chỉ Rx[0] hợp lệ. Sau lỗi MISO nhả, state WAIT_DESELECT.

## Thực hành từng bước

### Bước 1 – Bộ API public

```bash
cd ~/Github_Project/learning-stm32/Bai_14_SPI/project/SPI_Software
grep -nE "^Spi_ResultType SpiSoftware_|^Spi_StateType" SpiSoftware/SpiSoftware.h
```

### Bước 2 – Trạng thái và mã kết quả

```bash
cd ~/Github_Project/learning-stm32/Bai_14_SPI/project/SPI_Software
grep -nE "SPI_STATE_[A-Z_]+|SPI_RESULT_[A-Z_]+" SpiSoftware/SpiTypes.h | sed "s#/\*\*<.*##"
```

### Bước 3 – Biến driver trong RAM

```bash
cd ~/Github_Project/learning-stm32/Bai_14_SPI/project/SPI_Software
make EXAMPLE=Master >/dev/null 2>&1; arm-none-eabi-nm -n -S output/Master/Og/firmware.elf | grep -E " [bBdD] [A-Z][a-z]"
```

**Kết quả mong đợi:** SpiConfig 0x10 byte là bản copy của cấu hình; SpiState là trạng thái driver.

## Ví dụ output thật

```text
40:Spi_ResultType SpiSoftware_ValidateConfig(const SpiSoftware_ConfigType *Config);
49:Spi_ResultType SpiSoftware_Init(const SpiSoftware_ConfigType *Config);
57:Spi_ResultType SpiSoftware_DeInit(void);
64:Spi_StateType SpiSoftware_GetState(void);
80:Spi_ResultType SpiSoftware_Transmit(const uint8_t *TxData, uint16_t Length, uint16_t *Transferred);
92:Spi_ResultType SpiSoftware_Receive(uint8_t *RxData, uint16_t Length, uint16_t *Transferred);
105:Spi_ResultType SpiSoftware_TransmitReceive(const uint8_t *TxData, uint8_t *RxData, uint16_t Length,
```

```text
38:    SPI_STATE_UNINITIALIZED = 0, 
39:    SPI_STATE_READY,             
40:    SPI_STATE_BUSY,              
41:    SPI_STATE_WAIT_DESELECT      
46:    SPI_RESULT_OK = 0,           
47:    SPI_RESULT_INVALID_ARGUMENT, 
48:    SPI_RESULT_INVALID_CONFIG,   
49:    SPI_RESULT_NOT_INITIALIZED,  
50:    SPI_RESULT_INVALID_STATE,    
51:    SPI_RESULT_DIRECTION_ERROR,  
52:    SPI_RESULT_NO_DATA,          
53:    SPI_RESULT_TIMEOUT,          
54:    SPI_RESULT_ABORTED,          
55:    SPI_RESULT_SYNC_ERROR,       
56:    SPI_RESULT_LENGTH_ERROR
```

```text
20000000 00000001 D LastResult
20000004 00000004 B TransmitCount
20000008 00000002 B LastTransferred
2000000a 00000001 B LastTxData
2000000b 00000001 b SpiState
2000000c 00000010 b SpiConfig
```

## Lỗi hiểu thường gặp

- **Hiểu sai:** RX_ONLY ở master thì không lái MOSI. → **Thực tế:** master Receive vẫn phát DummyTxData để tạo clock.
- **Hiểu sai:** DelayCycles cho ra tốc độ SCK chính xác. → **Thực tế:** chỉ là số vòng NOP, chưa hiệu chuẩn.
- **Hiểu sai:** Done = Length nghĩa là OK. → **Thực tế:** LENGTH_ERROR có thể có Done = Length mà status vẫn lỗi.
- **Hiểu sai:** Timeout bắt được mọi chu kỳ bị lỡ. → **Thực tế:** bỏ lỡ nguyên chu kỳ có thể không phát hiện được.

## Tự kiểm tra

1. **Gọi Transmit khi Direction là RX_ONLY thì sao?** Đáp án: trả DIRECTION_ERROR trước khi tạo clock.
2. **NSS lên giữa byte thứ hai của giao dịch 3 byte thì Done bằng bao nhiêu?** Đáp án: Done = 1; chỉ Rx[0] hợp lệ.
3. **Sau lỗi, slave cần thấy gì để mở phiên mới?** Đáp án: NSS HIGH (thoát WAIT_DESELECT).

## Tóm tắt

- Cấu hình bằng enum, API blocking.
- Đọc status rồi mới dùng Done và buffer.
- Slave software phụ thuộc CPU kịp đuổi cạnh.

## Đọc tiếp

Chương 08 – SPI1: ngoại vi tạo clock và dịch bit

Dựa trên Bài 14 – SPI: cạnh clock, trao đổi byte và hai cách triển khai

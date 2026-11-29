/* Original practice content written for this app (not copied from official GMAT materials). */
window.GMAT_BANK = (() => {
  const L = ['A', 'B', 'C', 'D', 'E'];
  const DS = ['Chỉ (1) đủ, (2) không đủ', 'Chỉ (2) đủ, (1) không đủ', 'Cần cả (1) và (2) mới đủ', 'Mỗi dữ kiện riêng đều đủ', 'Cả hai vẫn không đủ'];
  const mc = (id, sec, topic, q, ch, ans, ex, extra = {}) => ({ id, sec, topic, type: 'mc', q, choices: ch, answer: L.indexOf(ans), ex, ...extra });
  const ds = (id, topic, q, s1, s2, ans, ex) => ({ id, sec: 'DI', topic: 'Data Sufficiency', sub: topic, type: 'mc', q: q + '\n(1) ' + s1 + '\n(2) ' + s2, choices: DS, answer: L.indexOf(ans), ex });
  const RC1 = 'Early project-management tools were built for construction, where tasks follow a fixed sequence: foundations before walls, walls before roofs. Planners could map every dependency months in advance, and a schedule that slipped by a week was considered a failure of execution rather than of planning. Software teams that adopted these tools in the 1980s and 1990s found that their requirements changed weekly, so detailed plans were often outdated within days. Agile methods responded not by abandoning planning but by shortening the planning cycle: a plan is revised every one to two weeks instead of once per project. Critics argue that frequent re-planning makes long-term budgets harder to forecast. Proponents reply that a budget built on an outdated plan is precise but not accurate.';
  const RC2 = 'Cities are often several degrees warmer than the surrounding countryside, a phenomenon known as the urban heat island. Dark surfaces such as asphalt absorb sunlight during the day and release heat at night, while buildings block the wind that would otherwise carry warm air away. Planting trees is the remedy most often proposed, and trees do cool streets through shade and evaporation. Yet a recent study of twelve European cities found that reflective "cool roofs" lowered night-time temperatures more than an equivalent investment in street trees, largely because roofs make up a greater share of a city\'s surface than do the streets that trees can shade. The authors caution, however, that cool roofs offer none of the other benefits of trees, such as filtering air and reducing flood risk.';
  const MSR = 'Source 1 (email from Purchasing): Supplier A charges €8.00 per unit. Shipping is free on orders of more than 1,000 units; otherwise shipping costs €500 per order.\nSource 2 (quote from Supplier B): €7.50 per unit plus a flat €300 shipping fee per order, regardless of order size.';
  const Q = [
    mc('q1', 'QR', 'Phần trăm', 'A store raises the price of a jacket by 20%, then reduces the new price by 25%. Compared with the original price, the final price is:', ['5% lower', '10% lower', '15% lower', 'unchanged', '5% higher'], 'B', '1,2 × 0,75 = 0,9 → giảm 10%. Bẫy: cộng trừ trực tiếp (+20 − 25 = −5%) ra A.'),
    mc('q2', 'QR', 'Tốc độ & năng suất', 'Machine A fills 600 bottles in 3 hours; Machine B fills 600 bottles in 2 hours. Working together at these rates, how many minutes do they need to fill 600 bottles?', ['60', '72', '75', '90', '150'], 'B', 'A = 200 chai/giờ, B = 300 chai/giờ → 500 chai/giờ. 600/500 = 1,2 giờ = 72 phút.'),
    mc('q3', 'QR', 'Đại số', 'If x + y = 12 and xy = 32, what is x² + y²?', ['64', '80', '96', '112', '144'], 'B', 'x² + y² = (x + y)² − 2xy = 144 − 64 = 80. Không cần tìm x, y.'),
    mc('q4', 'QR', 'Xác suất & tổ hợp', 'A bag holds 3 red and 2 blue marbles. Two marbles are drawn at random without replacement. What is the probability that both are red?', ['1/5', '3/10', '9/25', '2/5', '3/5'], 'B', '3/5 × 2/4 = 6/20 = 3/10. Bẫy 9/25 là trường hợp có hoàn lại.'),
    mc('q5', 'QR', 'Thống kê', 'The average of five numbers is 18. When one number is removed, the average of the remaining four is 16. What number was removed?', ['20', '22', '24', '26', '28'], 'D', 'Tổng 5 số = 90, tổng 4 số = 64 → số bị bỏ = 26.'),
    mc('q6', 'QR', 'Xác suất & tổ hợp', 'In how many ways can a committee of 3 be chosen from 6 people?', ['18', '20', '24', '120', '216'], 'B', 'C(6,3) = 6×5×4 / 3! = 20. 120 là chỉnh hợp (có thứ tự).'),
    mc('q7', 'QR', 'Phần trăm', '€1,000 is invested at 10% interest compounded annually. What is the value after 2 years?', ['€1,100', '€1,200', '€1,210', '€1,220', '€1,331'], 'C', '1000 × 1,1² = 1210. €1,200 là lãi đơn.'),
    mc('q8', 'QR', 'Tính chất số', 'If n is an integer, which of the following must be true of n² + n?', ['It is odd', 'It is even', 'It is a multiple of 3', 'It is prime', 'It is positive'], 'B', 'n² + n = n(n + 1): tích hai số nguyên liên tiếp luôn chẵn. Với n = 0 hoặc −1 thì bằng 0 nên E sai.'),
    mc('q9', 'QR', 'Tỉ lệ', 'The ratio of boys to girls in a class of 40 students is 3 : 5. How many more girls than boys are in the class?', ['5', '8', '10', '12', '15'], 'C', '40 chia 8 phần: 15 nam, 25 nữ → hơn 10.'),
    mc('q10', 'QR', 'Tốc độ & năng suất', 'A car travels 120 km at 60 km/h and returns along the same road at 40 km/h. What is its average speed for the round trip, in km/h?', ['45', '48', '50', '52', '55'], 'B', 'Tổng quãng đường 240 km, thời gian 2 + 3 = 5 giờ → 48 km/h. Bẫy: trung bình cộng 50.'),
    mc('q11', 'QR', 'Đại số', 'If 3x − 7 > 2x + 4 and x < 15, how many integer values can x take?', ['2', '3', '4', '5', '6'], 'B', '3x − 7 > 2x + 4 → x > 11. Vậy x ∈ {12, 13, 14}: 3 giá trị.'),
    mc('q12', 'QR', 'Phần trăm', 'A price is discounted by 10% and the discounted price is then reduced by a further 20%. The total discount on the original price is:', ['28%', '30%', '25%', '32%', '18%'], 'A', '0,9 × 0,8 = 0,72 → giảm 28%.'),
    mc('q13', 'QR', 'Tính chất số', 'When the positive integer n is divided by 6, the remainder is 4. What is the remainder when 2n is divided by 6?', ['0', '1', '2', '3', '4'], 'C', 'n = 6k + 4 → 2n = 12k + 8 = 6(2k + 1) + 2 → dư 2.'),
    mc('q14', 'QR', 'Đại số', '2¹⁰ + 2¹⁰ = ?', ['2¹¹', '2²⁰', '4¹⁰', '4²⁰', '2¹⁰⁰'], 'A', '2 × 2¹⁰ = 2¹¹.'),
    mc('q15', 'QR', 'Thống kê', 'What is the median of the set {3, 9, 4, 7, 12, 5}?', ['5', '5.5', '6', '7', '6.67'], 'C', 'Sắp xếp: 3, 4, 5, 7, 9, 12 → trung vị = (5 + 7)/2 = 6. 6.67 là trung bình cộng.'),

    mc('v1', 'VR', 'CR: Làm yếu', 'City X added three highway lanes last year, yet average rush-hour commute time did not fall. Therefore, adding road capacity does not reduce congestion.\n\nWhich of the following most seriously weakens the argument?', ['Most commuters in City X prefer highways to local roads.', 'Over the same year, the number of cars registered in City X rose by 18%.', 'Bus fares in City X were unchanged last year.', 'The highway project was completed ahead of schedule.', 'Several nearby cities also added highway lanes.'], 'B', 'Số xe tăng 18% là nguyên nhân khác: không mở đường có thể còn tắc hơn.'),
    mc('v2', 'VR', 'CR: Giả định', 'After Company A moved to a four-day work week, output per employee rose by 10%. So Company B should adopt a four-day week to raise its own productivity.\n\nThe argument assumes that:', ["Company B's employees work more hours than Company A's.", 'The factors that made the policy work at Company A are also present at Company B.', 'Output per employee is the only measure of productivity.', "Company A's profits rose after the change.", 'Most employees prefer a four-day week.'], 'B', 'So sánh hai công ty → ngầm giả định điều kiện tương đồng. Phủ định B thì kết luận sụp.'),
    mc('v3', 'VR', 'CR: Làm mạnh', 'A café introduced a loyalty card, and its monthly revenue rose 12% the following quarter. The owner concludes that the loyalty card caused the increase.\n\nWhich of the following, if true, most strengthens the conclusion?', ['The loyalty card cost very little to print.', 'Revenue at comparable cafés on the same street was flat during that quarter.', 'The café raised its prices by 12% at the start of the quarter.', 'The café extended its opening hours during the quarter.', 'Many customers say they like discounts.'], 'B', 'B loại trừ nguyên nhân chung của thị trường. C và D là nguyên nhân khác nên làm yếu.'),
    mc('v4', 'VR', 'CR: Suy luận', 'Every employee at Firm Z who was promoted this year had completed the leadership course. No employee who completed the leadership course had been at the firm for less than two years.\n\nIf the statements above are true, which of the following must be true?', ['Every employee with at least two years at the firm was promoted.', 'All employees who completed the course were promoted.', 'No employee promoted this year had been at the firm for less than two years.', 'Some promoted employees had been at the firm less than two years.', 'The leadership course takes two years to complete.'], 'C', 'Thăng chức → đã học khoá → đã ở công ty ≥ 2 năm. A và B đảo chiều mệnh đề.'),
    mc('v5', 'VR', 'CR: Lỗi lập luận', 'A survey of gym members found that 80% believe regular exercise improves sleep. Therefore, regular exercise improves sleep for most people.\n\nThe reasoning is most vulnerable to the criticism that it:', ['fails to define "regular exercise" precisely', 'treats the opinions of a possibly unrepresentative group as evidence of a fact about people in general', 'ignores that some gym members exercise rarely', 'relies on a sample that is too large', 'assumes that sleep cannot be improved in other ways'], 'B', 'Hai lỗi gộp trong B: mẫu khảo sát không đại diện (hội viên gym) và niềm tin ≠ sự thật.'),
    mc('v6', 'VR', 'CR: Nghịch lý', "Town Y's hospital added 40 beds last year, yet the average wait for a bed increased.\n\nWhich of the following best explains this apparent paradox?", ['The new beds were more comfortable than the old ones.', 'After the expansion, the hospital began admitting patients from three neighbouring towns whose hospitals had closed.', 'The hospital hired more nurses last year.', 'Most patients in Town Y prefer short stays.', 'Waiting times at other hospitals also fell.'], 'B', 'Cầu tăng nhanh hơn cung → chờ lâu hơn dù thêm giường.'),
    mc('v7', 'VR', 'CR: Giả định', 'To cut costs, Firm Q plans to replace paper invoices with emailed invoices, since emailing costs nothing per invoice.\n\nThe plan assumes that:', ['Most clients prefer paper invoices.', 'Switching to email will not create new costs, such as later payments, that outweigh the savings.', 'Firm Q sends more invoices than its competitors.', 'Email is the fastest way to send invoices.', 'Paper prices will rise next year.'], 'B', 'Kế hoạch "tiết kiệm" giả định không phát sinh chi phí lớn hơn ở chỗ khác.'),
    mc('v8', 'VR', 'CR: Làm yếu', 'Students who use flashcards score higher on vocabulary tests than students who do not. Therefore, using flashcards improves vocabulary.\n\nWhich of the following most weakens the argument?', ['Flashcards are available in many languages.', 'Students who use flashcards also spend about twice as many hours studying overall.', 'Some teachers recommend flashcards.', 'Vocabulary tests are given every month.', 'Flashcards can be made on paper or on a phone.'], 'B', 'Tổng thời gian học là biến gây nhiễu: tương quan chưa chắc là nhân quả.'),
    mc('v9', 'VR', 'RC: Ý chính', 'The primary purpose of the passage is to:', ['argue that agile methods should replace all traditional planning', 'explain how agile methods adapted planning to conditions unlike those of construction', 'criticize construction planners for poor execution', 'describe the history of the software industry', 'prove that long-term budgets cannot be forecast'], 'B', 'Đoạn văn so sánh bối cảnh xây dựng và phần mềm, rồi giải thích cách agile điều chỉnh. A, E quá mạnh.', { passage: RC1 }),
    mc('v10', 'VR', 'RC: Chi tiết', 'According to the passage, agile methods differ from earlier approaches mainly in that they:', ['eliminate formal planning', 'were first developed in construction', 'revise plans much more frequently', 'require fewer team members', 'fix the task sequence in advance'], 'C', '"not by abandoning planning but by shortening the planning cycle". A là bẫy ngược nghĩa.', { passage: RC1 }),
    mc('v11', 'VR', 'RC: Suy luận', 'The proponents\' reply in the last sentence suggests that:', ['budgets should never be written down', 'a forecast can look exact and still be wrong', 'agile projects always cost less', 'critics have no experience with software', 'precision matters more than accuracy'], 'B', '"precise but not accurate": chi tiết (precise) nhưng sai so với thực tế (not accurate).', { passage: RC1 }),
    mc('v12', 'VR', 'RC: Chi tiết', 'According to the passage, cool roofs outperformed street trees in the study mainly because:', ['roofs absorb more sunlight than asphalt', 'roofs cover a larger share of a city\'s surface than shaded streets do', 'trees do not cool streets at night', 'the study ignored evaporation', 'cool roofs also filter air'], 'B', 'Câu then chốt: "largely because roofs make up a greater share of a city\'s surface".', { passage: RC2 }),
    mc('v13', 'VR', 'RC: Chức năng', 'The author mentions filtering air and reducing flood risk most likely in order to:', ['show that the study\'s methods were flawed', 'point out benefits of trees that a temperature comparison leaves out', 'argue that cool roofs should be banned', 'explain why cities are warmer than the countryside', 'prove that trees are cheaper than cool roofs'], 'B', '"however" báo hiệu một giới hạn: so sánh chỉ đo nhiệt độ, chưa tính lợi ích khác của cây.', { passage: RC2 }),
    mc('v14', 'VR', 'RC: Suy luận', 'The passage suggests that the urban heat island is caused in part by:', ['too many street trees', 'buildings that reduce wind flow', 'reflective roofs', 'flooding', 'cooler countryside soils'], 'B', 'Câu 2: "buildings block the wind that would otherwise carry warm air away".', { passage: RC2 }),

    ds('d1', 'Tính chất số', 'Is the integer n even?', 'n² is even.', '3n is even.', 'D', 'n² chẵn → n chẵn; 3n chẵn mà 3 lẻ → n chẵn. Mỗi dữ kiện đều đủ.'),
    ds('d2', 'Đại số', 'What is the value of x?', 'x² = 9', 'x > 0', 'C', '(1) cho x = ±3; (2) chỉ biết x dương. Gộp lại x = 3.'),
    ds('d3', 'Đại số', 'What is the price of one pen?', '3 pens and 2 notebooks cost $13.', '6 pens and 4 notebooks cost $26.', 'E', '(2) chỉ là (1) nhân 2, nên gộp lại vẫn là một phương trình hai ẩn. Bẫy kinh điển: tưởng hai phương trình là đủ.'),
    ds('d4', 'Phần trăm', 'A store sold 120 shirts in March. How many shirts did it sell in April?', 'April sales were 25% higher than March sales.', 'Combined March and April sales were 270.', 'D', '(1) → 150; (2) → 270 − 120 = 150. Mỗi dữ kiện đều đủ.'),
    ds('d5', 'Tính chất số', 'Is the integer k divisible by 6?', 'k is divisible by 3.', 'k is divisible by 4.', 'C', 'Riêng (1): k = 3 (không), k = 6 (có). Riêng (2): k = 4, k = 12. Gộp: chia hết cho 12 → chia hết cho 6.'),
    ds('d6', 'Thống kê', 'What is the average (arithmetic mean) of a, b and c?', 'a + b = 14', 'c = 7', 'C', 'Cần tổng a + b + c = 21 → trung bình 7. Mỗi dữ kiện riêng thiếu phần còn lại.'),
    ds('d7', 'Logic', 'Did Team A win more than half of its games?', 'Team A won 9 games.', 'Team A lost fewer games than it won and had no ties.', 'B', '(2): thắng > thua và không hoà → thắng > một nửa. (1) không biết tổng số trận.'),
    ds('d8', 'Đại số', 'x is positive. Is x > 1?', 'x² > x', '1/x < 1', 'D', 'Với x > 0: (1) chia hai vế cho x → x > 1; (2) nhân hai vế với x → 1 < x. Cả hai đều đủ.'),
    { id: 't1', sec: 'DI', topic: 'Table Analysis', type: 'tf', q: 'Quarterly sales of four products:', table: [['Product', 'Q1 units', 'Q2 units', 'Price (USD)'], ['P', '400', '500', '20'], ['Q', '300', '270', '35'], ['R', '250', '300', '40'], ['S', '500', '450', '15']], statements: ['Product R had the highest Q2 revenue.', 'Exactly two products sold fewer units in Q2 than in Q1.', 'Total Q2 units exceeded total Q1 units by more than 5%.'], answer: [true, true, false], ex: 'Doanh thu Q2: P 10.000, Q 9.450, R 12.000, S 6.750. Q và S giảm. Tổng 1.450 → 1.520 = tăng 4,8%.' },
    { id: 't2', sec: 'DI', topic: 'Table Analysis', type: 'tf', q: 'Department budgets (€ thousand) and staff:', table: [['Department', '2025 budget', '2026 budget', 'Staff'], ['Sales', '400', '460', '20'], ['Operations', '650', '620', '35'], ['IT', '300', '360', '12'], ['HR', '150', '150', '8']], statements: ['IT had the largest percentage increase from 2025 to 2026.', 'In 2026, Operations had the highest budget per staff member.', 'The total budget grew by more than 5% from 2025 to 2026.'], answer: [true, false, true], ex: 'IT +20%, Sales +15%. Ngân sách/người 2026: IT 30, Sales 23, HR 18,75, Ops 17,7. Tổng 1.500 → 1.590 = +6%.' },
    { id: 'p1', sec: 'DI', topic: 'Two-Part Analysis', type: 'twopart', q: 'A project has a fixed cost F plus a variable cost of €40 per unit. Producing 500 units costs €35,000 in total.\n\nSelect the fixed cost F and the total cost of producing 800 units.', cols: ['Fixed cost F', 'Total cost at 800 units'], options: ['€15,000', '€20,000', '€32,000', '€47,000', '€52,000'], answer: [0, 3], ex: 'F = 35.000 − 500×40 = 15.000. Ở 800 đơn vị: 15.000 + 32.000 = 47.000.' },
    { id: 'p2', sec: 'DI', topic: 'Two-Part Analysis', type: 'twopart', q: 'Every member of a 12-person team speaks English, Italian or both. 9 speak English and 7 speak Italian.\n\nSelect the number who speak both languages and the number who speak only Italian.', cols: ['Speak both', 'Only Italian'], options: ['2', '3', '4', '5', '7'], answer: [2, 1], ex: 'Cả hai = 9 + 7 − 12 = 4. Chỉ tiếng Ý = 7 − 4 = 3.' },
    mc('m1', 'DI', 'Multi-Source Reasoning', 'For a single order of 800 units, which supplier is cheaper, and by how much?', ['Supplier A, by €200', 'Supplier B, by €600', 'Supplier B, by €100', 'Supplier A, by €600', 'Both cost the same'], 'B', 'A: 6.400 + 500 = 6.900. B: 6.000 + 300 = 6.300 → B rẻ hơn 600.', { passage: MSR }),
    mc('g1', 'DI', 'Graphics Interpretation', 'Based on the graph, the percent increase in monthly visitors from January to June is closest to:', ['44%', '85%', '110%', '120%', '210%'], 'C', '(84 − 40) / 40 = 1,1 → tăng 110%. Bẫy A: lấy hiệu 44 thay vì phần trăm; E: lấy 84/40 = 210% là tỉ số chứ không phải mức tăng.', { chart: { title: 'Monthly website visitors (thousands)', labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'], values: [40, 45, 60, 55, 70, 84] } }),
    mc('g2', 'DI', 'Graphics Interpretation', 'Based on the graph, in how many months did the number of visitors fall compared with the previous month?', ['0', '1', '2', '3', '4'], 'B', 'Chỉ tháng 4 giảm (60 → 55). Các tháng khác đều tăng.', { chart: { title: 'Monthly website visitors (thousands)', labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'], values: [40, 45, 60, 55, 70, 84] } }),
    mc('m2', 'DI', 'Multi-Source Reasoning', 'For a single order of 1,200 units, which supplier is cheaper, and by how much?', ['Supplier A, by €300', 'Supplier B, by €300', 'Supplier B, by €800', 'Supplier A, by €200', 'Both cost the same'], 'B', 'A: 9.600, miễn phí ship (> 1.000). B: 9.000 + 300 = 9.300 → B rẻ hơn 300.', { passage: MSR })
  ];
  const by = ids => ids.map(i => Q.find(x => x.id === i));
  const secs = { QR: 128, VR: 117, DI: 135 };
  const t = (id, name, sec, ids) => ({ id, name, sec, builtin: true, qids: ids, secs: ids.reduce((s, i) => s + secs[Q.find(x => x.id === i).sec], 0) });
  const tests = [
    t('qr1', 'Quant 1: Phần trăm, tốc độ, đại số', 'QR', ['q1', 'q2', 'q3', 'q4', 'q5', 'q6', 'q7', 'q8']),
    t('qr2', 'Quant 2: Tỉ lệ, số học, thống kê', 'QR', ['q9', 'q10', 'q11', 'q12', 'q13', 'q14', 'q15']),
    t('vr1', 'Verbal 1: Critical Reasoning', 'VR', ['v1', 'v2', 'v3', 'v4', 'v5', 'v6', 'v7', 'v8']),
    t('vr2', 'Verbal 2: Reading Comprehension', 'VR', ['v9', 'v10', 'v11', 'v12', 'v13', 'v14']),
    t('di1', 'Data Insights 1: Data Sufficiency', 'DI', ['d1', 'd2', 'd3', 'd4', 'd5', 'd6', 'd7', 'd8']),
    t('di2', 'Data Insights 2: Bảng, Two-Part, Multi-Source', 'DI', ['t1', 't2', 'p1', 'p2', 'm1', 'm2']),
    t('di3', 'Data Insights 3: Đọc biểu đồ', 'DI', ['g1', 'g2', 't1', 't2']),
    t('mix1', 'Mini mock: trộn 3 phần', 'MIX', ['q1', 'q3', 'q10', 'q13', 'v1', 'v4', 'v10', 'v12', 'd3', 'd5', 't1', 'p1'])
  ];
  const QTYPES = { PS: 'Problem Solving', DS: 'Data Sufficiency', CR: 'Critical Reasoning', RC: 'Reading Comp.', GT: 'Graphs & Tables', MSR: 'Multi-Source', TPA: 'Two-Part' };
  const qt = q => q.qtype || (q.sec === 'QR' ? 'PS' : q.sec === 'VR' ? (/^RC/.test(q.topic) || q.passage ? 'RC' : 'CR') : /Sufficiency/.test(q.topic) ? 'DS' : /Multi/.test(q.topic) ? 'MSR' : /Two/.test(q.topic) || q.type === 'twopart' ? 'TPA' : 'GT');
  Q.forEach(q => q.qtype = qt(q));
  return { questions: Q, tests, secTime: secs, QTYPES, qt };
})();

window.RADICALS = [
  ['人', '亻', 'rén', 'Nhân', 'người', 'Hình người đứng nghiêng, nhìn từ bên cạnh. Đứng bên trái chữ thì viết thành 亻.', '你他们'],
  ['口', '', 'kǒu', 'Khẩu', 'miệng', 'Hình cái miệng mở. Chữ có 口 thường liên quan đến ăn, nói, kêu.', '吃喝叫'],
  ['女', '', 'nǚ', 'Nữ', 'phụ nữ', 'Hình người phụ nữ quỳ, hai tay khoanh trước ngực.', '好妈姐'],
  ['子', '', 'zǐ', 'Tử', 'con, trẻ nhỏ', 'Hình đứa bé quấn tã, hai tay giơ lên.', '字学孩'],
  ['心', '忄', 'xīn', 'Tâm', 'tim, lòng', 'Hình quả tim. Bên trái chữ viết 忄; chữ có bộ này chỉ cảm xúc, suy nghĩ.', '想忙快'],
  ['手', '扌', 'shǒu', 'Thủ', 'tay', 'Hình bàn tay năm ngón. Bên trái viết 扌; chỉ hành động bằng tay.', '打找拿'],
  ['水', '氵', 'shuǐ', 'Thủy', 'nước', 'Hình dòng nước chảy. Bên trái viết 氵 (ba chấm thủy).', '河洗海'],
  ['火', '灬', 'huǒ', 'Hỏa', 'lửa', 'Hình ngọn lửa bốc lên. Ở dưới chữ viết 灬 (bốn chấm hỏa).', '热点烧'],
  ['木', '', 'mù', 'Mộc', 'cây, gỗ', 'Hình cái cây có cành trên, rễ dưới.', '树桌林'],
  ['土', '', 'tǔ', 'Thổ', 'đất', 'Hình mô đất nhô lên khỏi mặt đất.', '地城场'],
  ['金', '钅', 'jīn', 'Kim', 'kim loại, vàng', 'Hình quặng kim loại trong lòng đất. Bên trái viết 钅.', '钱铁错'],
  ['日', '', 'rì', 'Nhật', 'mặt trời, ngày', 'Hình mặt trời tròn có chấm ở giữa, sau vuông lại.', '明时早'],
  ['月', '', 'yuè', 'Nguyệt', 'mặt trăng; thịt (⺼)', 'Hình trăng khuyết. Trong nhiều chữ chỉ bộ phận cơ thể, 月 là dạng biến của 肉 (thịt).', '朋服脸'],
  ['目', '', 'mù', 'Mục', 'mắt', 'Hình con mắt dựng đứng.', '看眼睡'],
  ['言', '讠', 'yán', 'Ngôn', 'lời nói', 'Lời phát ra từ miệng. Bên trái viết 讠.', '说话语'],
  ['足', '⻊', 'zú', 'Túc', 'chân', 'Hình bàn chân và ống chân. Bên trái viết ⻊.', '跑跳路'],
  ['走', '', 'zǒu', 'Tẩu', 'đi, chạy', 'Hình người vung tay chạy trên bàn chân.', '起超越'],
  ['辶', '', 'chuò', 'Sước', 'bước đi', 'Dạng giản của 辵, chỉ sự di chuyển. Luôn bọc dưới góc trái chữ.', '这近远'],
  ['刀', '刂', 'dāo', 'Đao', 'con dao', 'Hình lưỡi dao. Bên phải chữ viết 刂.', '到别刚'],
  ['力', '', 'lì', 'Lực', 'sức lực', 'Hình cái cày, công cụ cần sức mạnh.', '动加努'],
  ['宀', '', 'mián', 'Miên', 'mái nhà', 'Hình mái nhà che phía trên.', '家字安'],
  ['广', '', 'guǎng', 'Nghiễm', 'mái hiên', 'Mái nhà dựa vào vách núi, chỉ nhà rộng.', '店床应'],
  ['门', '', 'mén', 'Môn', 'cửa', 'Hình cánh cửa hai bên.', '问间闻'],
  ['艹', '', 'cǎo', 'Thảo', 'cỏ', 'Hình hai nhánh cỏ, dạng viết trên đầu chữ của 艸.', '茶菜花'],
  ['竹', '⺮', 'zhú', 'Trúc', 'tre', 'Hình hai cành tre. Trên đầu chữ viết ⺮.', '笔答第'],
  ['纟', '', 'mì', 'Mịch', 'sợi tơ', 'Dạng giản của 糸, hình bó tơ xoắn. Chữ liên quan đến dệt, nối.', '红给经'],
  ['衣', '衤', 'yī', 'Y', 'áo', 'Hình cổ áo và vạt áo. Bên trái viết 衤 (khác 礻 ở một chấm).', '被衬裤'],
  ['食', '饣', 'shí', 'Thực', 'ăn', 'Hình nồi thức ăn có nắp. Bên trái viết 饣.', '饭饿饺'],
  ['贝', '', 'bèi', 'Bối', 'vỏ sò, tiền', 'Vỏ sò từng là tiền, nên chữ có 贝 thường liên quan đến tiền bạc.', '贵货账'],
  ['车', '', 'chē', 'Xa', 'xe', 'Hình cỗ xe nhìn từ trên xuống.', '辆轻输'],
  ['马', '', 'mǎ', 'Mã', 'ngựa', 'Hình con ngựa có bờm. Cũng làm phần âm trong 吗, 妈.', '吗妈骑'],
  ['鸟', '', 'niǎo', 'Điểu', 'chim', 'Hình con chim có mỏ, cánh, đuôi.', '鸡岛鸣'],
  ['雨', '', 'yǔ', 'Vũ', 'mưa', 'Hình giọt mưa rơi từ mây. Chữ chỉ hiện tượng thời tiết.', '雪零雷'],
  ['山', '', 'shān', 'Sơn', 'núi', 'Hình ba đỉnh núi.', '岁岛峰'],
  ['石', '', 'shí', 'Thạch', 'đá', 'Hình tảng đá dưới vách núi.', '碗研破'],
  ['田', '', 'tián', 'Điền', 'ruộng', 'Hình thửa ruộng chia ô.', '男留累'],
  ['王', '玉', 'wáng', 'Ngọc', 'ngọc', 'Bên trái chữ, 王 là dạng của 玉 (ngọc), không phải "vua".', '玩现球'],
  ['示', '礻', 'shì', 'Thị', 'thần linh, cúng', 'Hình bàn thờ. Bên trái viết 礻.', '礼视福'],
  ['阝', '', 'fù', 'Phụ (bên trái)', 'gò đất', 'Khi đứng bên trái là dạng của 阜 (gò đất).', '院阳除'],
  ['邑', '阝', 'yì', 'Ấp (bên phải)', 'vùng đất, thành', 'Khi đứng bên phải, 阝 là dạng của 邑 (vùng đất).', '都那部'],
  ['犬', '犭', 'quǎn', 'Khuyển', 'chó', 'Hình con chó. Bên trái viết 犭; chữ chỉ con vật.', '狗猫独'],
  ['疒', '', 'nè', 'Nạch', 'bệnh', 'Hình người nằm trên giường bệnh.', '病疼瘦'],
  ['彳', '', 'chì', 'Xích', 'bước chân', 'Nửa trái của 行 (ngã tư đường), chỉ đi lại.', '很得往'],
  ['攵', '', 'pū', 'Phộc', 'đánh nhẹ, hành động', 'Hình tay cầm gậy, dạng viết của 攴.', '教放收'],
  ['大', '', 'dà', 'Đại', 'to lớn', 'Hình người dang rộng tay chân.', '天太夫'],
  ['小', '', 'xiǎo', 'Tiểu', 'nhỏ', 'Ba chấm nhỏ, chỉ vật nhỏ bé.', '少尖尘'],
  ['又', '', 'yòu', 'Hựu', 'lại; tay phải', 'Hình bàn tay phải. Thường chỉ hành động của tay.', '对友欢'],
  ['页', '', 'yè', 'Hiệt', 'đầu', 'Hình cái đầu người. Chữ có 页 liên quan đến đầu, mặt.', '题颜顾'],
  ['米', '', 'mǐ', 'Mễ', 'gạo, hạt', 'Hình những hạt gạo rơi quanh bông lúa. Chữ có 米 thường liên quan đến lương thực, hạt nhỏ.', '粮精糖'],
  ['耳', '', 'ěr', 'Nhĩ', 'tai', 'Hình cái tai. Chữ có 耳 liên quan đến nghe, tai.', '取聪职'],
  ['见', '', 'jiàn', 'Kiến', 'thấy, nhìn', 'Dạng giản của 見: con mắt trên đôi chân người, chỉ việc nhìn thấy.', '视觉观'],
  ['白', '', 'bái', 'Bạch', 'trắng, rõ ràng', 'Hình ánh sáng trắng (hoặc hạt gạo trắng). Cũng làm phần âm trong nhiều chữ.', '的百皇'],
  ['牛', '牜', 'niú', 'Ngưu', 'con trâu, con bò', 'Hình đầu con trâu nhìn từ phía trước, có hai sừng. Khi đứng bên trái chữ thì viết thành 牜, nét ngang cuối hất lên (như trong 物, 特).', '物特牵']
];

import java.io.IOException;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;

public class LogoutServlet extends HttpServlet {

    @Override
    protected void doGet(HttpServletRequest request, HttpServletResponse response) 
            throws ServletException, IOException {
        
        // 既存のセッションを取得
        HttpSession session = request.getSession(false);
        
        if (session != null) {
            // セッションが存在すれば、それを無効にする
            session.invalidate();
            System.out.println("LogoutServlet: セッションを無効化しました。");
        }
        
        // ログインページにリダイレクト（画面遷移）
        response.sendRedirect("account.html");
    }
}

import java.io.IOException;
import java.io.PrintWriter;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;

public class GetUserInfoServlet extends HttpServlet {

    @Override
    protected void doGet(HttpServletRequest request, HttpServletResponse response) 
            throws ServletException, IOException {
        
        response.setContentType("application/json");
        response.setCharacterEncoding("UTF-8");
        PrintWriter out = response.getWriter();
        
        HttpSession session = request.getSession(false); // 既存のセッションを取得
        
        if (session != null && session.getAttribute("loggedInUser") != null) {
            // ログイン中の場合
            String username = (String) session.getAttribute("loggedInUser");
            // {"username": "tarou"} のようなJSONを返す
            out.print("{\"username\": \"" + username + "\"}");
        } else {
            // ログインしていない場合
            out.print("{\"username\": null}");
        }
        out.flush();
    }
}
